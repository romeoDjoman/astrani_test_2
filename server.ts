import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { Request, Response, NextFunction } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

const FX_RATES: Record<'EUR' | 'USD' | 'GBP' | 'XOF', number> = {
  EUR: 1,
  USD: 1.09,
  GBP: 0.85,
  XOF: 655.957,
};

const STRIPE_API_BASE = 'https://api.stripe.com/v1';
const CINETPAY_INIT_URL = 'https://api-checkout.cinetpay.com/v2/payment';
const CINETPAY_CHECK_URL = 'https://api-checkout.cinetpay.com/v2/payment/check';

interface CheckoutLineInput {
  name: string;
  quantity: number;
  unitEur: number;
  size?: string;
  colorway?: string;
}

function getStripeKey(): string {
  return (process.env.STRIPE_SECRET_KEY || '').trim();
}

function getStripeWebhookSecret(): string {
  return (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
}

function getCinetpayConfig(): { apiKey: string; siteId: string; secretKey: string } {
  return {
    apiKey: (process.env.CINETPAY_API_KEY || '').trim(),
    siteId: (process.env.CINETPAY_SITE_ID || '').trim(),
    secretKey: (process.env.CINETPAY_SECRET_KEY || '').trim(),
  };
}

function isAllowedPaymentUrl(rawUrl: unknown, provider: 'stripe' | 'cinetpay'): rawUrl is string {
  if (typeof rawUrl !== 'string' || !rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (provider === 'stripe') {
      return host === 'checkout.stripe.com' || host.endsWith('.stripe.com');
    }
    return host === 'checkout.cinetpay.com' || host.endsWith('.cinetpay.com');
  } catch {
    return false;
  }
}

function resolveBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || '').trim();
  if (configured && configured !== 'MY_APP_URL') {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fallback below
    }
  }
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  const safeHost = /^[a-zA-Z0-9.:-]+$/.test(rawHost) ? rawHost : `localhost:${PORT}`;
  const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const safeProto = rawProto === 'https' ? 'https' : 'http';
  return `${safeProto}://${safeHost}`;
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeCinetpayDescription(val: string): string {
  return val.replace(/[#/$_&]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Commande ASTRANI';
}

function isValidEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidOrderRef(ref: string): boolean {
  return /^[A-Za-z0-9_-]{4,60}$/.test(ref);
}

function validateAndComputeTotals(body: Record<string, unknown>): {
  error?: string;
  items: CheckoutLineInput[];
  subtotalEur: number;
  discountEur: number;
  shippingEur: number;
  totalEur: number;
} {
  const rawItems = body.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 50) {
    return {
      error: 'Panier invalide ou vide.',
      items: [],
      subtotalEur: 0,
      discountEur: 0,
      shippingEur: 0,
      totalEur: 0,
    };
  }

  const items: CheckoutLineInput[] = [];
  let subtotalEur = 0;

  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') {
      return { error: 'Article invalide.', items: [], subtotalEur: 0, discountEur: 0, shippingEur: 0, totalEur: 0 };
    }
    const r = raw as Record<string, unknown>;
    const name = sanitizeText(r.name, 140);
    const quantity = Number(r.quantity);
    const unitEur = Number(r.unitEur);

    if (!name || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return { error: 'Quantité ou libellé invalide.', items: [], subtotalEur: 0, discountEur: 0, shippingEur: 0, totalEur: 0 };
    }
    if (!Number.isFinite(unitEur) || unitEur <= 0 || unitEur > 5000) {
      return { error: 'Montant unitaire invalide.', items: [], subtotalEur: 0, discountEur: 0, shippingEur: 0, totalEur: 0 };
    }

    const roundedUnit = Math.round(unitEur * 100) / 100;
    subtotalEur += roundedUnit * quantity;
    items.push({
      name,
      quantity,
      unitEur: roundedUnit,
      size: sanitizeText(r.size, 20) || undefined,
      colorway: sanitizeText(r.colorway, 60) || undefined,
    });
  }

  subtotalEur = Math.round(subtotalEur * 100) / 100;
  const rawDiscount = Number(body.discountEur ?? 0);
  const rawShipping = Number(body.shippingEur ?? 0);

  if (!Number.isFinite(rawDiscount) || rawDiscount < 0 || rawDiscount > subtotalEur) {
    return { error: 'Remise invalide.', items: [], subtotalEur: 0, discountEur: 0, shippingEur: 0, totalEur: 0 };
  }
  if (!Number.isFinite(rawShipping) || rawShipping < 0 || rawShipping > 500) {
    return { error: 'Frais de livraison invalides.', items: [], subtotalEur: 0, discountEur: 0, shippingEur: 0, totalEur: 0 };
  }

  const discountEur = Math.round(rawDiscount * 100) / 100;
  const shippingEur = Math.round(rawShipping * 100) / 100;
  const totalEur = Math.round((Math.max(0, subtotalEur - discountEur) + shippingEur) * 100) / 100;

  if (totalEur <= 0 || totalEur > 50000) {
    return { error: 'Montant total hors limites.', items: [], subtotalEur: 0, discountEur: 0, shippingEur: 0, totalEur: 0 };
  }

  return { items, subtotalEur, discountEur, shippingEur, totalEur };
}

function timingSafeHexEqual(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length === 0 || bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

function verifyStripeSignature(rawBody: Buffer, sigHeader: string, secret: string): boolean {
  if (!sigHeader || !secret) return false;
  const parts = sigHeader.split(',');
  let timestamp = '';
  const signatures: string[] = [];
  for (const part of parts) {
    const [k, v] = part.trim().split('=');
    if (k === 't' && v) timestamp = v;
    if (k === 'v1' && v) signatures.push(v);
  }
  if (!timestamp || signatures.length === 0) return false;
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || Math.abs(Math.floor(Date.now() / 1000) - tsNum) > 300) {
    return false;
  }
  const signedPayload = `${timestamp}.${rawBody.toString('utf8')}`;
  const expected = crypto.createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex');
  return signatures.some((sig) => timingSafeHexEqual(expected, sig));
}

async function checkCinetpayTransaction(transactionId: string) {
  const { apiKey, siteId } = getCinetpayConfig();
  const res = await fetch(CINETPAY_CHECK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apikey: apiKey,
      site_id: siteId,
      transaction_id: transactionId,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const json = (await res.json().catch(() => ({}))) as {
    code?: string;
    message?: string;
    data?: {
      amount?: string | number;
      currency?: string;
      status?: string;
      payment_method?: string;
      payment_date?: string;
    };
  };
  const status = String(json.data?.status || 'UNKNOWN').toUpperCase();
  return {
    ok: res.ok,
    code: json.code || '',
    message: json.message || '',
    paid: status === 'ACCEPTED',
    status,
    amount: json.data?.amount ?? null,
    currency: json.data?.currency || 'XOF',
    paymentMethod: json.data?.payment_method || null,
    paymentDate: json.data?.payment_date || null,
    transactionId,
  };
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Stripe webhook requires the unparsed raw body for HMAC verification
  app.post(
    '/api/payments/stripe/webhook',
    express.raw({ type: 'application/json', limit: '1mb' }),
    (req: Request, res: Response) => {
      const webhookSecret = getStripeWebhookSecret();
      if (!webhookSecret) {
        res.status(503).json({ error: 'Stripe webhook secret not configured.' });
        return;
      }
      const sigHeader = String(req.headers['stripe-signature'] || '');
      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
      if (!verifyStripeSignature(rawBody, sigHeader, webhookSecret)) {
        res.status(400).json({ error: 'Invalid webhook signature.' });
        return;
      }
      try {
        const event = JSON.parse(rawBody.toString('utf8')) as { type?: string };
        res.status(200).json({ received: true, type: event.type || 'unknown' });
      } catch {
        res.status(400).json({ error: 'Invalid JSON payload.' });
      }
    }
  );

  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));

  // Read-only gateway configuration status (never returns secret values or key prefixes)
  app.get('/api/payments/status', (_req: Request, res: Response) => {
    const stripeKey = getStripeKey();
    const stripeWebhook = getStripeWebhookSecret();
    const { apiKey, siteId, secretKey } = getCinetpayConfig();
    const stripeConfigured = stripeKey.length > 0;
    const cinetpayConfigured = apiKey.length > 0 && siteId.length > 0;
    const stripeMode = !stripeConfigured
      ? 'unconfigured'
      : stripeKey.startsWith('sk_live_')
      ? 'live'
      : 'test';

    res.json({
      stripeConfigured,
      stripeMode,
      stripeWebhookConfigured: stripeWebhook.length > 0,
      cinetpayConfigured,
      cinetpayWebhookSecretConfigured: secretKey.length > 0,
    });
  });

  // Stripe Checkout Session (international cards, Apple Pay, Google Pay, SEPA)
  app.post('/api/payments/stripe/create-checkout-session', async (req: Request, res: Response) => {
    const stripeKey = getStripeKey();
    if (!stripeKey) {
      res.status(503).json({
        code: 'STRIPE_NOT_CONFIGURED',
        error:
          'Stripe n’est pas encore activé sur le serveur. Ajoutez STRIPE_SECRET_KEY dans les secrets de l’application.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const orderRef = sanitizeText(body.orderRef, 60);
    const customerEmail = sanitizeText(body.customerEmail, 160).toLowerCase();
    const locale = body.locale === 'en' ? 'en' : 'fr';
    const rawCurrency = String(body.currency || 'EUR').toUpperCase();
    const stripeCurrency: 'EUR' | 'USD' | 'GBP' =
      rawCurrency === 'USD' || rawCurrency === 'GBP' ? rawCurrency : 'EUR';

    if (!isValidOrderRef(orderRef)) {
      res.status(400).json({ error: 'Référence de commande invalide.' });
      return;
    }
    if (!isValidEmail(customerEmail)) {
      res.status(400).json({ error: 'Adresse e-mail client invalide.' });
      return;
    }

    const totals = validateAndComputeTotals(body);
    if (totals.error) {
      res.status(400).json({ error: totals.error });
      return;
    }

    const rate = FX_RATES[stripeCurrency];
    const netGoodsEur = Math.max(0, totals.subtotalEur - totals.discountEur);
    const totalMinor = Math.round(totals.totalEur * rate * 100);
    if (!Number.isInteger(totalMinor) || totalMinor < 50) {
      res.status(400).json({ error: 'Montant Stripe inférieur au minimum autorisé.' });
      return;
    }

    const baseUrl = resolveBaseUrl(req);
    const params = new URLSearchParams();
    params.set('mode', 'payment');
    params.set('customer_email', customerEmail);
    params.set('client_reference_id', orderRef);
    params.set('locale', locale);
    params.set('metadata[order_ref]', orderRef);
    params.set('metadata[source]', 'astrani_storefront');
    params.set(
      'success_url',
      `${baseUrl}/?payment=success&provider=stripe&ref=${encodeURIComponent(orderRef)}&session_id={CHECKOUT_SESSION_ID}`
    );
    params.set(
      'cancel_url',
      `${baseUrl}/?payment=cancelled&provider=stripe&ref=${encodeURIComponent(orderRef)}`
    );

    const summaryItems = totals.items
      .map((it) => `${it.quantity}× ${it.name}${it.size ? ` (T.${it.size})` : ''}`)
      .join(', ')
      .slice(0, 480);

    const goodsMinor = Math.round(netGoodsEur * rate * 100);
    const shippingMinor = Math.max(0, totalMinor - goodsMinor);

    params.set('line_items[0][quantity]', '1');
    params.set('line_items[0][price_data][currency]', stripeCurrency.toLowerCase());
    params.set('line_items[0][price_data][unit_amount]', String(goodsMinor > 0 ? goodsMinor : totalMinor));
    params.set('line_items[0][price_data][product_data][name]', `ASTRANI — ${orderRef}`);
    params.set('line_items[0][price_data][product_data][description]', summaryItems);

    if (goodsMinor > 0 && shippingMinor > 0) {
      params.set('line_items[1][quantity]', '1');
      params.set('line_items[1][price_data][currency]', stripeCurrency.toLowerCase());
      params.set('line_items[1][price_data][unit_amount]', String(shippingMinor));
      params.set(
        'line_items[1][price_data][product_data][name]',
        locale === 'fr' ? 'Livraison internationale suivie' : 'Tracked international shipping'
      );
    }

    try {
      const response = await fetch(`${STRIPE_API_BASE}/checkout/sessions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
        signal: AbortSignal.timeout(15000),
      });

      const data = (await response.json().catch(() => ({}))) as {
        id?: string;
        url?: string;
        error?: { message?: string };
      };

      if (!response.ok || !data.id || !isAllowedPaymentUrl(data.url, 'stripe')) {
        res.status(502).json({
          error: data.error?.message || 'Impossible d’ouvrir la session Stripe.',
        });
        return;
      }

      res.json({
        url: data.url,
        sessionId: data.id,
        currency: stripeCurrency,
        amountTotal: totalMinor,
      });
    } catch {
      res.status(502).json({ error: 'Erreur de communication avec Stripe.' });
    }
  });

  // Stripe session server-side verification
  app.get('/api/payments/stripe/verify-session', async (req: Request, res: Response) => {
    const stripeKey = getStripeKey();
    if (!stripeKey) {
      res.status(503).json({ code: 'STRIPE_NOT_CONFIGURED', error: 'Stripe non configuré.' });
      return;
    }

    const sessionId = sanitizeText(req.query.session_id, 180);
    if (!/^cs_[a-zA-Z0-9_]{8,160}$/.test(sessionId)) {
      res.status(400).json({ error: 'Identifiant de session Stripe invalide.' });
      return;
    }

    try {
      const response = await fetch(
        `${STRIPE_API_BASE}/checkout/sessions/${encodeURIComponent(sessionId)}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${stripeKey}` },
          signal: AbortSignal.timeout(15000),
        }
      );
      const data = (await response.json().catch(() => ({}))) as {
        status?: string;
        payment_status?: string;
        client_reference_id?: string;
        amount_total?: number;
        currency?: string;
        metadata?: { order_ref?: string };
      };

      if (!response.ok) {
        res.status(404).json({ error: 'Session Stripe introuvable.' });
        return;
      }

      res.json({
        paid: data.payment_status === 'paid',
        status: data.status || 'unknown',
        paymentStatus: data.payment_status || 'unpaid',
        orderRef: data.client_reference_id || data.metadata?.order_ref || null,
        amountTotal: data.amount_total ?? null,
        currency: String(data.currency || '').toUpperCase(),
      });
    } catch {
      res.status(502).json({ error: 'Erreur lors de la vérification Stripe.' });
    }
  });

  // CinetPay Checkout Initialization (Mobile Money: Wave, Orange, MTN, Moov & local cards)
  app.post('/api/payments/cinetpay/init', async (req: Request, res: Response) => {
    const { apiKey, siteId } = getCinetpayConfig();
    if (!apiKey || !siteId) {
      res.status(503).json({
        code: 'CINETPAY_NOT_CONFIGURED',
        error:
          'CinetPay n’est pas encore activé sur le serveur. Ajoutez CINETPAY_API_KEY et CINETPAY_SITE_ID dans les secrets de l’application.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const orderRef = sanitizeText(body.orderRef, 40);
    const customerName = sanitizeText(body.customerName, 100);
    const customerEmail = sanitizeText(body.customerEmail, 160).toLowerCase();
    const customerPhone = sanitizeText(body.customerPhone, 30);
    const address = sanitizeText(body.address, 180) || 'Abidjan';
    const city = sanitizeText(body.city, 80) || 'Abidjan';
    const rawCountry = sanitizeText(body.countryCode, 2).toUpperCase();
    const countryCode = /^[A-Z]{2}$/.test(rawCountry) ? rawCountry : 'CI';
    const locale = body.locale === 'en' ? 'en' : 'fr';
    const channels = body.channel === 'ALL' ? 'ALL' : 'MOBILE_MONEY';

    if (!isValidOrderRef(orderRef)) {
      res.status(400).json({ error: 'Référence de commande invalide.' });
      return;
    }
    if (!customerName || !isValidEmail(customerEmail)) {
      res.status(400).json({ error: 'Coordonnées client invalides.' });
      return;
    }

    const totals = validateAndComputeTotals(body);
    if (totals.error) {
      res.status(400).json({ error: totals.error });
      return;
    }

    // CinetPay requires XOF amounts to be an integer multiple of 5 (>= 100 FCFA)
    const amountXof = Math.max(100, Math.round((totals.totalEur * FX_RATES.XOF) / 5) * 5);
    const nonce = crypto.randomBytes(3).toString('hex').toUpperCase();
    const transactionId = `${orderRef.replace(/[^A-Za-z0-9-]/g, '')}-${nonce}`.slice(0, 50);

    const nameParts = customerName.split(/\s+/).filter(Boolean);
    const firstName = nameParts[0] || customerName;
    const lastName = nameParts.slice(1).join(' ') || firstName;
    const baseUrl = resolveBaseUrl(req);

    const payload = {
      apikey: apiKey,
      site_id: siteId,
      transaction_id: transactionId,
      amount: amountXof,
      currency: 'XOF',
      alternative_currency: 'EUR',
      description: sanitizeCinetpayDescription(`Commande ASTRANI ${orderRef}`),
      customer_id: orderRef,
      customer_name: lastName.slice(0, 60),
      customer_surname: firstName.slice(0, 60),
      customer_email: customerEmail,
      customer_phone_number: customerPhone,
      customer_address: address.slice(0, 120),
      customer_city: city.slice(0, 60),
      customer_country: countryCode,
      customer_state: countryCode,
      customer_zip_code: '00225',
      notify_url: `${baseUrl}/api/payments/cinetpay/notify`,
      return_url: `${baseUrl}/?payment=success&provider=cinetpay&ref=${encodeURIComponent(orderRef)}&tx=${encodeURIComponent(transactionId)}`,
      channels,
      lang: locale,
      metadata: orderRef,
    };

    try {
      const response = await fetch(CINETPAY_INIT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000),
      });
      const json = (await response.json().catch(() => ({}))) as {
        code?: string;
        message?: string;
        description?: string;
        data?: { payment_url?: string; payment_token?: string };
      };

      const paymentUrl = json.data?.payment_url;
      if (!response.ok || json.code !== '201' || !isAllowedPaymentUrl(paymentUrl, 'cinetpay')) {
        res.status(502).json({
          error: json.description || json.message || 'Impossible d’initialiser le paiement CinetPay.',
        });
        return;
      }

      res.json({
        paymentUrl,
        paymentToken: json.data?.payment_token || null,
        transactionId,
        amountXof,
        currency: 'XOF',
      });
    } catch {
      res.status(502).json({ error: 'Erreur de communication avec CinetPay.' });
    }
  });

  // CinetPay transaction verification (server-to-server)
  app.post('/api/payments/cinetpay/verify', async (req: Request, res: Response) => {
    const { apiKey, siteId } = getCinetpayConfig();
    if (!apiKey || !siteId) {
      res.status(503).json({ code: 'CINETPAY_NOT_CONFIGURED', error: 'CinetPay non configuré.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const transactionId = sanitizeText(body.transactionId, 80);
    if (!/^[A-Za-z0-9_-]{4,80}$/.test(transactionId)) {
      res.status(400).json({ error: 'Identifiant de transaction invalide.' });
      return;
    }

    try {
      const result = await checkCinetpayTransaction(transactionId);
      res.json(result);
    } catch {
      res.status(502).json({ error: 'Erreur lors de la vérification CinetPay.' });
    }
  });

  // CinetPay IPN webhook (validates x-token HMAC when secret is set + re-checks server-side)
  app.post('/api/payments/cinetpay/notify', async (req: Request, res: Response) => {
    const { apiKey, siteId, secretKey } = getCinetpayConfig();
    if (!apiKey || !siteId) {
      res.status(503).json({ error: 'CinetPay not configured.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const txId = sanitizeText(body.cpm_trans_id, 80);
    if (!/^[A-Za-z0-9_-]{4,80}$/.test(txId)) {
      res.status(400).json({ error: 'Invalid transaction id.' });
      return;
    }

    if (secretKey) {
      const xToken = String(req.headers['x-token'] || '');
      const fields = [
        'cpm_site_id',
        'cpm_trans_id',
        'cpm_trans_date',
        'cpm_amount',
        'cpm_currency',
        'signature',
        'payment_method',
        'cel_phone_num',
        'cpm_phone_prefixe',
        'cpm_language',
        'cpm_version',
        'cpm_payment_config',
        'cpm_page_action',
        'cpm_custom',
        'cpm_designation',
        'cpm_error_message',
      ];
      const concat = fields.map((f) => String(body[f] ?? '')).join('');
      const expected = crypto.createHmac('sha256', secretKey).update(concat, 'utf8').digest('hex');
      if (!xToken || !timingSafeHexEqual(expected, xToken)) {
        res.status(401).json({ error: 'Invalid CinetPay notification signature.' });
        return;
      }
    }

    try {
      const verified = await checkCinetpayTransaction(txId);
      res.status(200).json({ received: true, paid: verified.paid, status: verified.status });
    } catch {
      res.status(502).json({ error: 'Failed to verify CinetPay transaction.' });
    }
  });

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`ASTRANI server running on http://${HOST}:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : 'unknown error');
  process.exit(1);
});
