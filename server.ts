import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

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
const CINETPAY_LIVE_BASE = 'https://api.cinetpay.co';
const CINETPAY_SANDBOX_BASE = 'https://api.cinetpay.net';

interface CheckoutLineInput {
  name: string;
  quantity: number;
  unitEur: number;
  size?: string;
  colorway?: string;
}

interface CinetpayTokenCache {
  fingerprint: string;
  token: string;
  expiresAt: number;
}

let cinetpayTokenCache: CinetpayTokenCache | null = null;

function getStripeKey(): string {
  return (process.env.STRIPE_SECRET_KEY || '').trim();
}

function getStripeWebhookSecret(): string {
  return (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
}

function getCinetpayConfig(): {
  apiKey: string;
  apiPassword: string;
  webhookSecret: string;
  baseUrl: string;
  mode: 'live' | 'test' | 'unconfigured';
} {
  const apiKey = (process.env.CINETPAY_API_KEY || '').trim();
  const apiPassword = (process.env.CINETPAY_API_PASSWORD || '').trim();
  const webhookSecret = (
    process.env.CINETPAY_WEBHOOK_SECRET ||
    process.env.CINETPAY_SECRET_KEY ||
    ''
  ).trim();
  const isConfigured = apiKey.length > 0 && apiPassword.length > 0;
  const isLive = apiKey.startsWith('sk_live_');
  const baseUrl = isLive ? CINETPAY_LIVE_BASE : CINETPAY_SANDBOX_BASE;
  const mode: 'live' | 'test' | 'unconfigured' = !isConfigured
    ? 'unconfigured'
    : isLive
    ? 'live'
    : 'test';
  return { apiKey, apiPassword, webhookSecret, baseUrl, mode };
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
    return (
      host === 'checkout.cinetpay.com' ||
      host.endsWith('.cinetpay.com') ||
      host.endsWith('.cinetpay.co') ||
      host.endsWith('.cinetpay.net')
    );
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

function verifyCinetpaySignature(rawBody: Buffer, sigHeader: string, secret: string): boolean {
  if (!sigHeader || !secret) return false;
  const trimmed = sigHeader.trim();
  const candidates: string[] = [];
  for (const part of trimmed.split(',')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx > 0) {
      const k = part.slice(0, eqIdx).trim().toLowerCase();
      const v = part.slice(eqIdx + 1).trim();
      if ((k === 'v1' || k === 'sha256') && v) candidates.push(v);
    } else if (part.trim()) {
      candidates.push(part.trim());
    }
  }
  if (candidates.length === 0) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return candidates.some((sig) => timingSafeHexEqual(expected, sig));
}

const DIAL_CODES: Record<string, string> = {
  CI: '+225',
  SN: '+221',
  BF: '+226',
  ML: '+223',
  TG: '+228',
  BJ: '+229',
  NE: '+227',
  GW: '+245',
  CM: '+237',
  GA: '+241',
  CG: '+242',
  CD: '+243',
  GN: '+224',
  FR: '+33',
  BE: '+32',
  CH: '+41',
  GB: '+44',
  US: '+1',
  CA: '+1',
  DE: '+49',
  ES: '+34',
  IT: '+39',
  NL: '+31',
  MA: '+212',
  TN: '+216',
};

function normalizeCinetpayPhone(raw: string, countryCode: string): string | null {
  const cleaned = raw.replace(/[\s().-]+/g, '').trim();
  if (!cleaned) return null;
  let normalized = cleaned;
  if (normalized.startsWith('00')) {
    normalized = '+' + normalized.slice(2);
  }
  if (!normalized.startsWith('+')) {
    const dial = DIAL_CODES[countryCode] || '';
    const digitsOnly = normalized.replace(/\D/g, '');
    if (!dial || !digitsOnly) return null;
    if (countryCode === 'CI' && digitsOnly.length === 10) {
      normalized = `${dial}${digitsOnly}`;
    } else if (digitsOnly.startsWith(dial.slice(1))) {
      normalized = `+${digitsOnly}`;
    } else {
      normalized = `${dial}${digitsOnly.replace(/^0+/, '')}`;
    }
  }
  const digits = normalized.replace(/\D/g, '');
  if (!/^\d{8,15}$/.test(digits)) return null;
  return `+${digits}`;
}

class CinetpayApiError extends Error {
  statusCode: number;
  cinetpayCode: string;
  cinetpayStatus: string;

  constructor(
    message: string,
    opts: { statusCode?: number; cinetpayCode?: string | number; cinetpayStatus?: string } = {}
  ) {
    super(message);
    this.name = 'CinetpayApiError';
    this.statusCode = opts.statusCode ?? 502;
    this.cinetpayCode = opts.cinetpayCode !== undefined ? String(opts.cinetpayCode) : '';
    this.cinetpayStatus = opts.cinetpayStatus ? String(opts.cinetpayStatus) : '';
  }
}

function sanitizeCinetpayErrorText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const { apiKey, apiPassword, webhookSecret } = getCinetpayConfig();
  let text = raw.replace(/[\r\n]+/g, ' ').trim();
  for (const secret of [apiKey, apiPassword, webhookSecret]) {
    if (secret && secret.length >= 4) {
      text = text.split(secret).join('[REDACTED]');
    }
  }
  return text.slice(0, 220);
}

function formatCinetpayUserError(
  err: unknown,
  locale: 'fr' | 'en',
  fallbackFr: string
): string {
  if (err instanceof CinetpayApiError) {
    const code = err.cinetpayCode;
    const st = err.cinetpayStatus.toUpperCase();
    const detail = sanitizeCinetpayErrorText(err.message);
    if (code === '1005' || st === 'INVALID_CREDENTIALS') {
      return locale === 'fr'
        ? 'Identifiants CinetPay refusés (code 1005) : vérifiez CINETPAY_API_KEY et CINETPAY_API_PASSWORD dans vos secrets.'
        : 'CinetPay rejected credentials (code 1005): verify CINETPAY_API_KEY and CINETPAY_API_PASSWORD in your secrets.';
    }
    if (/ip|whitelist|forbidden|unauthorized|access/i.test(`${st} ${detail}`) || err.statusCode === 403) {
      return locale === 'fr'
        ? `Accès CinetPay refusé (${code || err.statusCode}${detail ? ` : ${detail}` : ''}). Vérifiez la liste blanche IP dans votre tableau de bord CinetPay.`
        : `CinetPay access denied (${code || err.statusCode}${detail ? `: ${detail}` : ''}). Check the IP whitelist in your CinetPay dashboard.`;
    }
    if (detail) {
      return `CinetPay (${code || st || err.statusCode}) : ${detail}`;
    }
  }
  return fallbackFr;
}

async function getCinetpayAccessToken(forceRefresh = false): Promise<string> {
  const { apiKey, apiPassword, baseUrl } = getCinetpayConfig();
  if (!apiKey || !apiPassword) {
    throw new CinetpayApiError('CinetPay credentials not configured', { statusCode: 503 });
  }
  const fingerprint = crypto
    .createHash('sha256')
    .update(`${baseUrl}\0${apiKey}\0${apiPassword}`, 'utf8')
    .digest('hex');

  if (
    !forceRefresh &&
    cinetpayTokenCache &&
    cinetpayTokenCache.fingerprint === fingerprint &&
    cinetpayTokenCache.expiresAt > Date.now() + 60_000
  ) {
    return cinetpayTokenCache.token;
  }

  const res = await fetch(`${baseUrl}/v1/oauth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      api_key: apiKey,
      api_password: apiPassword,
    }),
    signal: AbortSignal.timeout(15000),
  });

  const json = (await res.json().catch(() => ({}))) as {
    code?: string | number;
    status?: string;
    access_token?: string;
    expires_in?: number | string;
    message?: string;
    description?: string;
    error?: string;
    data?: {
      access_token?: string;
      expires_in?: number | string;
    };
  };

  const token = json.access_token || json.data?.access_token;
  if (!res.ok || !token || typeof token !== 'string') {
    const safeDesc = sanitizeCinetpayErrorText(
      json.description || json.message || json.error || json.status || `HTTP ${res.status}`
    );
    console.error('[CinetPay] oauth/login failed', {
      httpStatus: res.status,
      code: json.code ?? null,
      status: json.status ?? null,
      description: safeDesc,
    });
    throw new CinetpayApiError(safeDesc, {
      statusCode: res.status,
      cinetpayCode: json.code,
      cinetpayStatus: json.status,
    });
  }

  const expiresInSec = Number(json.expires_in ?? json.data?.expires_in ?? 3600);
  const ttlMs = Number.isFinite(expiresInSec) && expiresInSec > 120 ? expiresInSec * 1000 : 3600_000;
  cinetpayTokenCache = {
    fingerprint,
    token,
    expiresAt: Date.now() + ttlMs,
  };
  return token;
}

async function fetchCinetpayWithAuth(
  endpointPath: string,
  init: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> }
): Promise<globalThis.Response> {
  const { baseUrl } = getCinetpayConfig();
  const token = await getCinetpayAccessToken(false);
  const doFetch = (bearer: string) =>
    fetch(`${baseUrl}${endpointPath}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.headers || {}),
        Authorization: `Bearer ${bearer}`,
      },
      signal: AbortSignal.timeout(15000),
    });

  const first = await doFetch(token);
  if (first.status !== 401 && first.status !== 422) return first;
  // CinetPay v1 returns HTTP 422 with code 1002 / INVALID_TOKEN for expired/invalid bearer tokens
  if (first.status === 422) {
    const clone = (await first.clone().json().catch(() => ({}))) as {
      code?: string | number;
      status?: string;
    };
    const isInvalidToken =
      String(clone.code ?? '') === '1002' ||
      String(clone.status ?? '').toUpperCase() === 'INVALID_TOKEN';
    if (!isInvalidToken) return first;
  }
  const freshToken = await getCinetpayAccessToken(true);
  return doFetch(freshToken);
}

async function checkCinetpayTransaction(transactionId: string) {
  const res = await fetchCinetpayWithAuth(`/v1/payment/${encodeURIComponent(transactionId)}`, {
    method: 'GET',
  });
  const json = (await res.json().catch(() => ({}))) as {
    code?: string | number;
    status?: string;
    transaction_status?: string;
    message?: string;
    payment_method?: string;
    payment_date?: string;
    amount?: string | number;
    currency?: string;
    data?: {
      amount?: string | number;
      currency?: string;
      status?: string;
      transaction_status?: string;
      payment_method?: string;
      payment_date?: string;
    };
  };
  const rawTxStatus =
    json.data?.transaction_status ||
    json.data?.status ||
    json.transaction_status ||
    json.status ||
    'UNKNOWN';
  const status = String(rawTxStatus).toUpperCase();
  const paidStatuses = ['SUCCESS', 'SUCCEEDED', 'ACCEPTED', 'VALIDATED', 'COMPLETED', 'PAID'];
  return {
    ok: res.ok,
    code: json.code !== undefined ? String(json.code) : '',
    message: json.message || '',
    paid: paidStatuses.includes(status),
    status,
    amount: json.data?.amount ?? json.amount ?? null,
    currency: json.data?.currency || json.currency || 'XOF',
    paymentMethod: json.data?.payment_method || json.payment_method || null,
    paymentDate: json.data?.payment_date || json.payment_date || null,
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

  // CinetPay webhook requires the raw body for optional X-CinetPay-Signature HMAC verification
  app.post(
    '/api/payments/cinetpay/notify',
    express.raw({ type: '*/*', limit: '1mb' }),
    async (req: Request, res: Response) => {
      const { apiKey, apiPassword, webhookSecret } = getCinetpayConfig();
      if (!apiKey || !apiPassword) {
        res.status(503).json({ error: 'CinetPay not configured.' });
        return;
      }
      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
      if (webhookSecret) {
        const sigHeader = String(req.headers['x-cinetpay-signature'] || '');
        if (!verifyCinetpaySignature(rawBody, sigHeader, webhookSecret)) {
          res.status(401).json({ error: 'Invalid CinetPay webhook signature.' });
          return;
        }
      }
      let payload: Record<string, unknown> = {};
      try {
        const text = rawBody.toString('utf8').trim();
        if (text.startsWith('{')) {
          payload = JSON.parse(text) as Record<string, unknown>;
        } else if (text) {
          payload = Object.fromEntries(new URLSearchParams(text).entries());
        }
      } catch {
        res.status(400).json({ error: 'Invalid webhook payload.' });
        return;
      }
      const dataObj =
        payload.data && typeof payload.data === 'object'
          ? (payload.data as Record<string, unknown>)
          : {};
      const txId = sanitizeText(
        dataObj.merchant_transaction_id ??
          payload.merchant_transaction_id ??
          dataObj.transaction_id ??
          payload.transaction_id ??
          payload.cpm_trans_id,
        80
      );
      if (!/^[A-Za-z0-9_-]{4,80}$/.test(txId)) {
        res.status(400).json({ error: 'Invalid transaction id.' });
        return;
      }
      try {
        const verified = await checkCinetpayTransaction(txId);
        res.status(200).json({ received: true, paid: verified.paid, status: verified.status });
      } catch {
        res.status(502).json({ error: 'Failed to verify CinetPay transaction.' });
      }
    }
  );

  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));

  // Read-only visitor country hint from trusted reverse-proxy headers (no external call)
  app.get('/api/geo', (req: Request, res: Response) => {
    const headerCandidates = [
      req.headers['cf-ipcountry'],
      req.headers['x-appengine-country'],
      req.headers['x-vercel-ip-country'],
      req.headers['x-country-code'],
      req.headers['x-geo-country'],
    ];
    let countryCode: string | null = null;
    for (const raw of headerCandidates) {
      const val = (Array.isArray(raw) ? raw[0] : raw || '').trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(val) && val !== 'XX' && val !== 'ZZ' && val !== 'T1') {
        countryCode = val;
        break;
      }
    }
    const acceptLanguage = String(req.headers['accept-language'] || '').slice(0, 120) || null;
    res.setHeader('Cache-Control', 'no-store');
    res.json({ countryCode, acceptLanguage });
  });

  // Read-only gateway configuration status (never returns secret values or key prefixes)
  app.get('/api/payments/status', (_req: Request, res: Response) => {
    const stripeKey = getStripeKey();
    const stripeWebhook = getStripeWebhookSecret();
    const { apiKey, apiPassword, webhookSecret, mode: cinetpayMode } = getCinetpayConfig();
    const stripeConfigured = stripeKey.length > 0;
    const cinetpayConfigured = apiKey.length > 0 && apiPassword.length > 0;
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
      cinetpayMode,
      cinetpayWebhookSecretConfigured: webhookSecret.length > 0,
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

  // CinetPay v1 Payment Initialization (Mobile Money: Wave, Orange, MTN, Moov & local cards)
  app.post('/api/payments/cinetpay/init', async (req: Request, res: Response) => {
    const { apiKey, apiPassword } = getCinetpayConfig();
    if (!apiKey || !apiPassword) {
      res.status(503).json({
        code: 'CINETPAY_NOT_CONFIGURED',
        error:
          'CinetPay n’est pas encore activé sur le serveur. Ajoutez CINETPAY_API_KEY et CINETPAY_API_PASSWORD dans les secrets de l’application.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const orderRef = sanitizeText(body.orderRef, 40);
    const customerName = sanitizeText(body.customerName, 100);
    const customerEmail = sanitizeText(body.customerEmail, 160).toLowerCase();
    const customerPhone = sanitizeText(body.customerPhone, 30);
    const rawCountry = sanitizeText(body.countryCode, 2).toUpperCase();
    const countryCode = /^[A-Z]{2}$/.test(rawCountry) ? rawCountry : 'CI';
    const locale = body.locale === 'en' ? 'en' : 'fr';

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

    const basePayload: Record<string, unknown> = {
      merchant_transaction_id: transactionId,
      amount: amountXof,
      currency: 'XOF',
      designation: sanitizeCinetpayDescription(`Commande ASTRANI ${orderRef}`),
      lang: locale,
      client_first_name: firstName.slice(0, 60),
      client_last_name: lastName.slice(0, 60),
      client_email: customerEmail,
      success_url: `${baseUrl}/?payment=success&provider=cinetpay&ref=${encodeURIComponent(orderRef)}&tx=${encodeURIComponent(transactionId)}`,
      failed_url: `${baseUrl}/?payment=cancelled&provider=cinetpay&ref=${encodeURIComponent(orderRef)}&tx=${encodeURIComponent(transactionId)}`,
      notify_url: `${baseUrl}/api/payments/cinetpay/notify`,
    };
    const normalizedPhone = normalizeCinetpayPhone(customerPhone, countryCode);
    const initialPayload: Record<string, unknown> = normalizedPhone
      ? { ...basePayload, client_phone_number: normalizedPhone }
      : { ...basePayload };

    type CinetpayInitJson = {
      code?: string | number;
      status?: string;
      message?: string;
      description?: string;
      error?: string;
      errors?: Record<string, unknown>;
      payment_url?: string;
      payment_token?: string;
      transaction_id?: string;
      data?: {
        payment_url?: string;
        payment_token?: string;
        transaction_id?: string;
      };
    };

    try {
      const submitInit = async (bodyPayload: Record<string, unknown>) => {
        const resInit = await fetchCinetpayWithAuth('/v1/payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyPayload),
        });
        const parsed = (await resInit.json().catch(() => ({}))) as CinetpayInitJson;
        return { resInit, parsed };
      };

      let { resInit: response, parsed: json } = await submitInit(initialPayload);
      let paymentUrl = json.payment_url || json.data?.payment_url;

      // CinetPay v1 can return HTTP 200 "OK" with no payment_url when client_phone_number format is rejected
      if (
        normalizedPhone &&
        (!response.ok || !isAllowedPaymentUrl(paymentUrl, 'cinetpay'))
      ) {
        console.warn('[CinetPay] retrying /v1/payment without client_phone_number');
        const retry = await submitInit(basePayload);
        response = retry.resInit;
        json = retry.parsed;
        paymentUrl = json.payment_url || json.data?.payment_url;
      }

      if (!response.ok || !isAllowedPaymentUrl(paymentUrl, 'cinetpay')) {
        const errorDetail = sanitizeCinetpayErrorText(
          json.description || json.message || json.error || json.status || ''
        );
        console.error('[CinetPay] /v1/payment failed', {
          httpStatus: response.status,
          code: json.code ?? null,
          status: json.status ?? null,
          description: errorDetail,
          errorFields:
            json.errors && typeof json.errors === 'object' ? Object.keys(json.errors) : null,
          hasPaymentUrl: Boolean(paymentUrl),
        });
        const userMessage = errorDetail
          ? `CinetPay (${json.code ?? response.status}) : ${errorDetail}`
          : 'Impossible d’initialiser le paiement CinetPay.';
        res.status(502).json({
          error: userMessage,
          ...(json.code !== undefined ? { cinetpayCode: String(json.code) } : {}),
        });
        return;
      }

      res.json({
        paymentUrl,
        paymentToken:
          json.payment_token ||
          json.data?.payment_token ||
          json.transaction_id ||
          json.data?.transaction_id ||
          null,
        transactionId,
        amountXof,
        currency: 'XOF',
      });
    } catch (err) {
      if (!(err instanceof CinetpayApiError)) {
        console.error('[CinetPay] network/runtime error', {
          name: err instanceof Error ? err.name : 'unknown',
          message: sanitizeCinetpayErrorText(err instanceof Error ? err.message : String(err)),
        });
      }
      res.status(502).json({
        error: formatCinetpayUserError(err, locale, 'Erreur de communication avec CinetPay.'),
      });
    }
  });

  // CinetPay transaction verification (server-to-server)
  app.post('/api/payments/cinetpay/verify', async (req: Request, res: Response) => {
    const { apiKey, apiPassword } = getCinetpayConfig();
    if (!apiKey || !apiPassword) {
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
    } catch (err) {
      res.status(502).json({
        error: formatCinetpayUserError(err, 'fr', 'Erreur lors de la vérification CinetPay.'),
      });
    }
  });

  // Direct download for compressed ASTRANI favicon (< 1 MB)
  app.get('/api/download/favicon', (_req: Request, res: Response) => {
    const candidates = [
      path.resolve(__dirname, 'public', 'favicon-astrani-compressed.png'),
      path.resolve(__dirname, 'dist', 'favicon-astrani-compressed.png'),
    ];
    const target = candidates.find((filePath) => fs.existsSync(filePath));
    if (!target) {
      res.status(404).json({ error: 'Compressed favicon not found.' });
      return;
    }
    res.download(target, 'favicon-astrani-compressed.png');
  });

  // Standalone download page for compressed favicon (supports right-click / long-press & Blob download)
  app.get('/telecharger-favicon', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.send(`<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Télécharger le favicon ASTRANI (494 Ko)</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background: #faf6ee;
        color: #38251a;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      }
      .card {
        width: 100%;
        max-width: 460px;
        background: #fff;
        border-radius: 28px;
        padding: 32px 24px;
        box-shadow: 0 24px 60px -30px rgba(56, 37, 26, 0.25);
        text-align: center;
      }
      h1 {
        margin: 0 0 8px;
        font-size: 24px;
        font-weight: 600;
      }
      .meta {
        margin: 0 0 22px;
        font-size: 13px;
        color: #7c6756;
      }
      .preview {
        background: #f3ece0;
        border-radius: 20px;
        padding: 20px;
        margin-bottom: 22px;
      }
      .preview img {
        display: block;
        width: 100%;
        max-width: 260px;
        height: auto;
        margin: 0 auto;
        border-radius: 16px;
      }
      .actions {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        box-sizing: border-box;
        padding: 13px 20px;
        border-radius: 999px;
        border: 0;
        font-size: 14px;
        font-weight: 600;
        text-decoration: none;
        cursor: pointer;
      }
      .btn-primary {
        background: #38251a;
        color: #faf6ee;
      }
      .btn-primary:hover { background: #965a2b; }
      .btn-secondary {
        background: #efe8dc;
        color: #38251a;
      }
      .hint {
        margin: 18px 0 0;
        font-size: 12.5px;
        line-height: 1.5;
        color: #63554a;
      }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>Favicon ASTRANI compressé</h1>
      <p class="meta">494 Ko (0,48 Mo) · 1254 × 1254 px · PNG</p>
      <div class="preview">
        <img src="/favicon-astrani-compressed.png" alt="Favicon ASTRANI compressé" />
      </div>
      <div class="actions">
        <button id="dl-btn" type="button" class="btn btn-primary">
          Télécharger le fichier PNG (494 Ko)
        </button>
        <a href="/favicon-astrani-compressed.png" class="btn btn-secondary">
          Ouvrir l’image seule
        </a>
        <a href="/" class="btn btn-secondary">
          Retour à la boutique
        </a>
      </div>
      <p id="status" class="hint">
        Astuce : vous pouvez aussi faire un <strong>clic droit</strong> (ou un <strong>appui long</strong> sur mobile) directement sur l’image ci-dessus puis choisir « Enregistrer l’image sous… ».
      </p>
    </main>
    <script>
      document.getElementById('dl-btn').addEventListener('click', async function () {
        var btn = this;
        var status = document.getElementById('status');
        btn.disabled = true;
        btn.textContent = 'Préparation du fichier…';
        try {
          var res = await fetch('/favicon-astrani-compressed.png');
          if (!res.ok) throw new Error('HTTP ' + res.status);
          var blob = await res.blob();
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = 'favicon-astrani-compressed.png';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
          status.textContent = 'Téléchargement lancé ! Si votre navigateur le bloque, faites un clic droit ou un appui long sur l’image ci-dessus pour l’enregistrer.';
        } catch (err) {
          window.location.href = '/api/download/favicon';
        } finally {
          btn.disabled = false;
          btn.textContent = 'Télécharger le fichier PNG (494 Ko)';
        }
      });
    </script>
  </body>
</html>`);
  });

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 middleware mode still injects /@vite/client with a dead WS connect call when hmr/ws are false
    app.get('/@vite/client', async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR disabled in preview */'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch {
        next();
      }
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
