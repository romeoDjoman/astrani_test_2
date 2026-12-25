import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Smartphone,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CartItem,
  Currency,
  Locale,
  OrderRecord,
  Product,
  PromoCode,
  ShippingZoneConfig,
  SiteSettings,
} from '../types/astrani';
import {
  computeTaxAndIncoterm,
  formatPrice,
  generateOrderRef,
  generateTrackingCode,
  getEffectivePriceEur,
} from '../utils/format';
import {
  createOrderInDb,
  validatePromoCodeInDb,
} from '../lib/firestoreService';
import { INITIAL_PROMO_CODES } from '../data/defaults';
import { useAuth } from '../context/AuthContext';
import { currencyForZone, getZoneIdForCountry } from '../utils/geo';
import { AuthFormPanel } from './AuthFormPanel';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  locale: Locale;
  currency: Currency;
  detectedCountryCode?: string | null;
  onCurrencyChange?: (currency: Currency) => void;
  settings: SiteSettings;
  shippingZones: ShippingZoneConfig[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: OrderRecord) => void;
  onOpenInvoice: (order: OrderRecord) => void;
  onOpenGDPR: () => void;
}

type PaymentRailId = 'stripe' | 'cinetpay';

interface PaymentGatewayStatus {
  stripeConfigured: boolean;
  stripeMode: 'live' | 'test' | 'unconfigured';
  cinetpayConfigured: boolean;
}

const CINETPAY_OPERATORS = [
  { id: 'Wave', label: 'Wave' },
  { id: 'Orange Money', label: 'Orange Money' },
  { id: 'MTN MoMo', label: 'MTN MoMo' },
  { id: 'Moov Money', label: 'Moov Money' },
];

const PAYMENT_OPTIONS: {
  id: PaymentRailId;
  rail: 'Stripe' | 'CinetPay';
  title: { fr: string; en: string };
  subtitle: { fr: string; en: string };
  methods: string;
}[] = [
  {
    id: 'stripe',
    rail: 'Stripe',
    title: {
      fr: 'Stripe — Paiement international',
      en: 'Stripe — International payment',
    },
    subtitle: {
      fr: 'Cartes bancaires, Apple Pay, Google Pay, SEPA (EUR / USD / GBP)',
      en: 'Cards, Apple Pay, Google Pay, SEPA (EUR / USD / GBP)',
    },
    methods: 'Visa · Mastercard · Apple Pay',
  },
  {
    id: 'cinetpay',
    rail: 'CinetPay',
    title: {
      fr: 'CinetPay — Paiement mobile',
      en: 'CinetPay — Mobile payment',
    },
    subtitle: {
      fr: 'Mobile Money Côte d’Ivoire & zone UEMOA (FCFA / XOF)',
      en: 'Mobile Money Côte d’Ivoire & WAEMU (XOF)',
    },
    methods: 'Wave · Orange · MTN · Moov',
  },
];

export function CartCheckoutDrawer({
  open,
  onClose,
  cart,
  products,
  locale,
  currency,
  detectedCountryCode,
  onCurrencyChange,
  settings,
  shippingZones,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
  onOpenInvoice,
  onOpenGDPR,
}: CartCheckoutDrawerProps) {
  const { user, profile } = useAuth();
  const [step, setStep] = useState<'cart' | 'checkout' | 'done'>('cart');
  const [showAuthBox, setShowAuthBox] = useState(false);

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [checkingPromo, setCheckingPromo] = useState(false);

  const [zoneInitialized, setZoneInitialized] = useState(false);
  const [zoneId, setZoneId] = useState(() =>
    getZoneIdForCountry(detectedCountryCode, shippingZones)
  );
  const [countryCode, setCountryCode] = useState(() => (detectedCountryCode || 'FR').toUpperCase());
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [city, setCity] = useState('');

  const [differentBilling, setDifferentBilling] = useState(false);
  const [billName, setBillName] = useState('');
  const [billAddress, setBillAddress] = useState('');
  const [billPostal, setBillPostal] = useState('');
  const [billCity, setBillCity] = useState('');
  const [billCountry, setBillCountry] = useState('FR');

  const [paymentId, setPaymentId] = useState<PaymentRailId>('stripe');
  const [mobileOperator, setMobileOperator] = useState<string>('Wave');
  const [gatewayStatus, setGatewayStatus] = useState<PaymentGatewayStatus | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [paymentSession, setPaymentSession] = useState<{
    provider: PaymentRailId;
    url?: string;
    sessionId?: string;
    transactionId?: string;
    amountXof?: number;
    notConfigured?: boolean;
    message?: string;
    verified?: 'idle' | 'checking' | 'paid' | 'pending' | 'error';
  } | null>(null);

  useEffect(() => {
    if (profile) {
      if (!fullName) setFullName(`${profile.firstname} ${profile.lastname}`.trim());
      if (!email) setEmail(profile.email);
      if (!phone && profile.phone) setPhone(profile.phone);
      const defAddr = profile.addresses.find((a) => a.isDefault) || profile.addresses[0];
      if (defAddr && !address) {
        setAddress(defAddr.address);
        setPostalCode(defAddr.postalCode);
        setCity(defAddr.city);
        setCountryCode(defAddr.countryCode);
      }
    } else if (user) {
      if (!fullName && user.displayName) setFullName(user.displayName);
      if (!email && user.email) setEmail(user.email);
    }
  }, [profile, user]);

  useEffect(() => {
    if (!zoneInitialized && detectedCountryCode && shippingZones.length > 0) {
      const nextZoneId = getZoneIdForCountry(detectedCountryCode, shippingZones);
      setZoneId(nextZoneId);
      setCountryCode(detectedCountryCode.toUpperCase());
      const nextPay: PaymentRailId =
        nextZoneId === 'ci' || nextZoneId === 'west_africa' ? 'cinetpay' : 'stripe';
      setPaymentId(nextPay);
      setZoneInitialized(true);
    }
  }, [detectedCountryCode, shippingZones, zoneInitialized]);

  useEffect(() => {
    if (open) {
      fetch('/api/payments/status')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) {
            setGatewayStatus({
              stripeConfigured: Boolean(data.stripeConfigured),
              stripeMode: data.stripeMode || 'unconfigured',
              cinetpayConfigured: Boolean(data.cinetpayConfigured),
            });
          }
        })
        .catch(() => setGatewayStatus(null));
    } else {
      setSubmitError(null);
      setShowAuthBox(false);
      if (step === 'done') {
        setStep('cart');
        setPaymentSession(null);
      }
    }
  }, [open]);

  if (!open) return null;

  const lines = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const colorway =
        product.colorways.find((c) => c.id === item.colorwayId) || product.colorways[0];
      const unitEur = getEffectivePriceEur(product);
      return { item, product, colorway, unitEur, lineTotalEur: unitEur * item.quantity };
    })
    .filter(Boolean) as {
    item: CartItem;
    product: Product;
    colorway: Product['colorways'][number];
    unitEur: number;
    lineTotalEur: number;
  }[];

  const subtotalEur = lines.reduce((sum, l) => sum + l.lineTotalEur, 0);

  let discountEur = 0;
  if (appliedPromo && subtotalEur >= appliedPromo.minCartEur) {
    discountEur =
      appliedPromo.type === 'percentage'
        ? Math.round((subtotalEur * appliedPromo.value) / 100 * 100) / 100
        : Math.min(appliedPromo.value, subtotalEur);
  }

  const discountedSubtotal = Math.max(0, subtotalEur - discountEur);
  const activeZone =
    shippingZones.find((z) => z.id === zoneId) || shippingZones[0];
  const fromEu =
    settings.warehouseMode === 'europe_hub' ||
    (settings.warehouseMode === 'hybrid' && (zoneId === 'france' || zoneId === 'eu' || zoneId === 'europe_non_eu'));
  const baseShippingEur = fromEu ? activeZone.feeFromEuEur : activeZone.feeFromAbidjanEur;
  const shippingEur =
    discountedSubtotal >= activeZone.freeThresholdEur ? 0 : baseShippingEur;

  const { incoterm, vatIncludedEur } = computeTaxAndIncoterm(
    discountedSubtotal,
    activeZone.id,
    settings.warehouseMode,
    activeZone.vatRate
  );
  const totalEur = Math.round((discountedSubtotal + shippingEur) * 100) / 100;

  const handleApplyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setCheckingPromo(true);
    setPromoError(null);
    try {
      let found: PromoCode | null = null;
      try {
        found = await validatePromoCodeInDb(code);
      } catch {
        found = null;
      }
      if (!found) {
        found = INITIAL_PROMO_CODES.find((p) => p.code.toUpperCase() === code) || null;
      }
      if (!found || !found.isActive) {
        setPromoError(locale === 'fr' ? 'Code promo invalide.' : 'Invalid promo code.');
        setAppliedPromo(null);
        return;
      }
      if (found.expiryDate && new Date(found.expiryDate) < new Date()) {
        setPromoError(locale === 'fr' ? 'Ce code a expiré.' : 'This code has expired.');
        setAppliedPromo(null);
        return;
      }
      if (subtotalEur < found.minCartEur) {
        setPromoError(
          locale === 'fr'
            ? `Minimum requis : ${formatPrice(found.minCartEur, currency, locale, settings.currencyRates)}`
            : `Minimum cart: ${formatPrice(found.minCartEur, currency, locale, settings.currencyRates)}`
        );
        setAppliedPromo(null);
        return;
      }
      setAppliedPromo(found);
      setPromoError(null);
    } finally {
      setCheckingPromo(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (lines.length === 0) return;

    setSubmitting(true);
    try {
      const selectedPay =
        PAYMENT_OPTIONS.find((p) => p.id === paymentId) || PAYMENT_OPTIONS[0];
      const ref = generateOrderRef();
      const trackingCode = generateTrackingCode(countryCode);
      const shippingAddr = {
        fullName: fullName.trim(),
        address: address.trim(),
        postalCode: postalCode.trim(),
        city: city.trim(),
        countryCode,
        phone: phone.trim(),
      };
      const billingAddr = differentBilling
        ? {
            fullName: billName.trim() || fullName.trim(),
            address: billAddress.trim() || address.trim(),
            postalCode: billPostal.trim() || postalCode.trim(),
            city: billCity.trim() || city.trim(),
            countryCode: billCountry || countryCode,
            phone: phone.trim(),
          }
        : shippingAddr;

      const paymentMethodLabel =
        selectedPay.id === 'cinetpay'
          ? `CinetPay — ${mobileOperator}`
          : 'Stripe — Carte internationale';

      const orderItems = lines.map((l) => ({
        sku: l.product.sku,
        name: l.product.name[locale],
        size: l.item.size,
        colorway: l.colorway?.name[locale] || '',
        quantity: l.item.quantity,
        unitEur: l.unitEur,
      }));

      const draftOrder: OrderRecord = {
        id: `ord_${Date.now()}`,
        userId: user ? user.uid : 'guest',
        reference: ref,
        createdAt: new Date().toISOString(),
        customerName: fullName.trim(),
        customerEmail: email.trim(),
        customerPhone: phone.trim(),
        billingAddress: billingAddr,
        shippingAddress: shippingAddr,
        countryCode,
        city: city.trim(),
        address: address.trim(),
        currency,
        subtotalEur,
        discountEur,
        promoCode: appliedPromo?.code || null,
        shippingEur,
        vatIncludedEur,
        totalEur,
        paymentMethod: paymentMethodLabel,
        paymentRail: selectedPay.rail,
        dispatchHub: fromEu ? 'europe_hub' : 'abidjan',
        status: 'pending',
        trackingCode,
        incoterm,
        items: orderItems,
      };

      // 1. Initialize secure server-side payment session FIRST before recording order or clearing cart
      let nextSession: typeof paymentSession = null;
      if (selectedPay.id === 'stripe') {
        const res = await fetch('/api/payments/stripe/create-checkout-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderRef: ref,
            customerEmail: email.trim(),
            currency: currency === 'XOF' ? 'EUR' : currency,
            locale,
            items: orderItems,
            discountEur,
            shippingEur,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.url) {
          nextSession = {
            provider: 'stripe',
            url: data.url,
            sessionId: data.sessionId,
            verified: 'idle',
          };
        } else {
          setSubmitError(
            data.error ||
              (locale === 'fr' ? 'Session Stripe indisponible.' : 'Stripe session unavailable.')
          );
          return;
        }
      } else {
        const res = await fetch('/api/payments/cinetpay/init', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderRef: ref,
            customerName: fullName.trim(),
            customerEmail: email.trim(),
            customerPhone: phone.trim(),
            address: address.trim(),
            city: city.trim(),
            countryCode,
            locale,
            channel: 'MOBILE_MONEY',
            items: orderItems,
            discountEur,
            shippingEur,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.paymentUrl) {
          nextSession = {
            provider: 'cinetpay',
            url: data.paymentUrl,
            transactionId: data.transactionId,
            amountXof: data.amountXof,
            verified: 'idle',
          };
        } else {
          setSubmitError(
            data.error ||
              (locale === 'fr'
                ? 'Session CinetPay indisponible.'
                : 'CinetPay session unavailable.')
          );
          return;
        }
      }

      // 2. Persist order (Firestore when signed in, localStorage for guest checkout)
      let persisted: OrderRecord = draftOrder;
      if (user) {
        persisted = await createOrderInDb(draftOrder, user.uid);
      } else {
        try {
          const raw = localStorage.getItem('astrani_guest_orders_v1');
          const prev = raw ? (JSON.parse(raw) as OrderRecord[]) : [];
          const next = [draftOrder, ...(Array.isArray(prev) ? prev : [])].slice(0, 20);
          localStorage.setItem('astrani_guest_orders_v1', JSON.stringify(next));
        } catch {
          // Local storage unavailable; keep order in memory for this session
        }
      }
      setCreatedOrder(persisted);
      onOrderCreated(persisted);
      setPaymentSession(nextSession);

      // 3. Redirect immediately to the hosted payment page when running outside an iframe
      let isTopWindow = false;
      try {
        isTopWindow = window.self === window.top;
      } catch {
        isTopWindow = false;
      }
      if (isTopWindow && nextSession?.url) {
        window.location.assign(nextSession.url);
        return;
      }

      setStep('done');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : locale === 'fr'
          ? 'Impossible d’ouvrir la page de paiement.'
          : 'Unable to open payment page.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPayment = async () => {
    if (!paymentSession) return;
    setPaymentSession((prev) => (prev ? { ...prev, verified: 'checking' } : prev));
    try {
      if (paymentSession.provider === 'stripe' && paymentSession.sessionId) {
        const res = await fetch(
          `/api/payments/stripe/verify-session?session_id=${encodeURIComponent(paymentSession.sessionId)}`
        );
        const data = await res.json().catch(() => ({}));
        if (data.paid) {
          setCreatedOrder((prev) => (prev ? { ...prev, status: 'paid' } : prev));
          onClearCart();
          setAppliedPromo(null);
          setPromoInput('');
        }
        setPaymentSession((prev) =>
          prev
            ? {
                ...prev,
                verified: data.paid ? 'paid' : 'pending',
                message: data.paid
                  ? locale === 'fr'
                    ? 'Paiement Stripe confirmé avec succès.'
                    : 'Stripe payment confirmed.'
                  : locale === 'fr'
                  ? 'Paiement encore en attente de confirmation.'
                  : 'Payment still awaiting confirmation.',
              }
            : prev
        );
      } else if (paymentSession.provider === 'cinetpay' && paymentSession.transactionId) {
        const res = await fetch('/api/payments/cinetpay/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transactionId: paymentSession.transactionId }),
        });
        const data = await res.json().catch(() => ({}));
        if (data.paid) {
          setCreatedOrder((prev) => {
            if (!prev) return prev;
            const updated: OrderRecord = { ...prev, status: 'paid' };
            if (prev.userId === 'guest') {
              try {
                const raw = localStorage.getItem('astrani_guest_orders_v1');
                const list = raw ? (JSON.parse(raw) as OrderRecord[]) : [];
                if (Array.isArray(list)) {
                  localStorage.setItem(
                    'astrani_guest_orders_v1',
                    JSON.stringify(list.map((o) => (o.reference === prev.reference ? updated : o)))
                  );
                }
              } catch {
                // ignore storage errors
              }
            }
            return updated;
          });
          onClearCart();
          setAppliedPromo(null);
          setPromoInput('');
        }
        setPaymentSession((prev) =>
          prev
            ? {
                ...prev,
                verified: data.paid ? 'paid' : 'pending',
                message: data.paid
                  ? locale === 'fr'
                    ? 'Paiement CinetPay confirmé avec succès.'
                    : 'CinetPay payment confirmed.'
                  : locale === 'fr'
                  ? 'Paiement mobile encore en attente de validation.'
                  : 'Mobile payment still awaiting confirmation.',
              }
            : prev
        );
      }
    } catch {
      setPaymentSession((prev) =>
        prev
          ? {
              ...prev,
              verified: 'error',
              message:
                locale === 'fr'
                  ? 'Vérification impossible pour le moment.'
                  : 'Unable to verify payment right now.',
            }
          : prev
      );
    }
  };

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 bg-[#241913]/50 backdrop-blur-sm flex justify-end no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'fr' ? 'Panier' : 'Bag'}
    >
      <div
        className="animate-drawer-in w-full max-w-[490px] h-full bg-[#FCF9F4] border-l border-[#38251A]/10 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#38251A]/10">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#965A2B]" strokeWidth={1.7} />
            <h2 className="font-display text-[22px] text-[#38251A]">
              {step === 'cart'
                ? locale === 'fr'
                  ? 'Votre panier'
                  : 'Your bag'
                : step === 'checkout'
                ? locale === 'fr'
                  ? 'Finaliser la commande'
                  : 'Checkout'
                : paymentSession?.verified === 'paid'
                ? locale === 'fr'
                  ? 'Paiement confirmé'
                  : 'Payment confirmed'
                : locale === 'fr'
                ? 'Paiement en attente'
                : 'Awaiting payment'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#EFE8DC] text-[#38251A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {step === 'done' && createdOrder && (
            <div className="py-6 text-center space-y-5">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#EFE8DC] flex items-center justify-center text-[#965A2B]">
                {paymentSession?.verified === 'paid' ? (
                  <CheckCircle2 className="w-8 h-8 text-emerald-700" />
                ) : paymentSession?.notConfigured || paymentSession?.verified === 'error' ? (
                  <AlertCircle className="w-8 h-8 text-[#965A2B]" />
                ) : (
                  <CheckCircle2 className="w-8 h-8" />
                )}
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-[28px] text-[#38251A]">
                  {paymentSession?.verified === 'paid'
                    ? locale === 'fr'
                      ? 'Paiement confirmé'
                      : 'Payment confirmed'
                    : paymentSession?.url
                    ? locale === 'fr'
                      ? 'Finalisez votre paiement'
                      : 'Complete your payment'
                    : locale === 'fr'
                    ? 'Commande enregistrée'
                    : 'Order recorded'}
                </h3>
                <p className="font-mono text-[14px] text-[#965A2B] font-semibold">
                  {createdOrder.reference}
                </p>
                <p className="text-[13px] text-[#63554A] max-w-xs mx-auto">
                  {createdOrder.paymentMethod}
                </p>
              </div>

              {paymentSession?.url && (
                <div className="rounded-2xl bg-[#EFE8DC]/70 p-4 space-y-3 text-left">
                  <p className="text-[13px] text-[#38251A] leading-relaxed">
                    {paymentSession.provider === 'stripe'
                      ? locale === 'fr'
                        ? 'Ouvrez la page officielle Stripe dans un nouvel onglet pour régler votre commande, puis cliquez sur « Vérifier mon paiement ».'
                        : 'Open the official Stripe Checkout page in a new tab to pay, then click “Verify my payment”.'
                      : locale === 'fr'
                      ? `Ouvrez la page sécurisée CinetPay (${paymentSession.amountXof?.toLocaleString('fr-FR')} FCFA) dans un nouvel onglet pour saisir vos infos Mobile Money, puis cliquez sur « Vérifier mon paiement ».`
                      : `Open the secure CinetPay page (${paymentSession.amountXof?.toLocaleString('en-GB')} XOF) in a new tab to pay, then click “Verify my payment”.`}
                  </p>
                  <div className="flex flex-col gap-2">
                    <a
                      href={paymentSession.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13.5px] font-medium hover:bg-[#965A2B] transition-colors"
                    >
                      <Lock className="w-4 h-4" />
                      <span>
                        {paymentSession.provider === 'stripe'
                          ? locale === 'fr'
                            ? 'Payer via Stripe'
                            : 'Pay with Stripe'
                          : locale === 'fr'
                          ? 'Payer via CinetPay'
                          : 'Pay with CinetPay'}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={handleVerifyPayment}
                      disabled={paymentSession.verified === 'checking'}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#38251A] text-[12.5px] font-medium hover:bg-[#EFE8DC] cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${paymentSession.verified === 'checking' ? 'animate-spin' : ''}`}
                      />
                      <span>
                        {locale === 'fr' ? 'Vérifier mon paiement' : 'Verify my payment'}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {paymentSession?.message && (
                <div
                  className={`rounded-2xl px-4 py-3 text-[12.5px] leading-relaxed text-left ${
                    paymentSession.verified === 'paid'
                      ? 'bg-emerald-50 text-emerald-900'
                      : paymentSession.verified === 'error'
                      ? 'bg-red-50 text-red-800'
                      : 'bg-[#EFE8DC] text-[#38251A]'
                  }`}
                >
                  {paymentSession.message}
                </div>
              )}

              <div className="flex flex-col gap-2.5 pt-2">
                {paymentSession?.verified === 'paid' && (
                  <button
                    type="button"
                    onClick={() => onOpenInvoice(createdOrder)}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13.5px] font-medium hover:bg-[#965A2B] cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    <span>{locale === 'fr' ? 'Voir / Imprimer la facture' : 'View / Print invoice'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-full border border-[#38251A]/15 text-[13px] text-[#38251A] hover:bg-[#EFE8DC] cursor-pointer"
                >
                  {locale === 'fr' ? 'Continuer la visite' : 'Continue browsing'}
                </button>
              </div>
            </div>
          )}

          {step === 'cart' && (
            <>
              {lines.length === 0 ? (
                <div className="py-16 text-center space-y-3 text-[#63554A]">
                  <p className="text-[15px]">
                    {locale === 'fr' ? 'Votre panier est vide.' : 'Your bag is empty.'}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] cursor-pointer"
                  >
                    {locale === 'fr' ? 'Découvrir la collection' : 'Explore collection'}
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    {lines.map(({ item, product, colorway, unitEur }) => {
                      const img = colorway?.image || product.image;
                      return (
                        <div
                          key={item.key}
                          className="flex gap-4 p-3 rounded-2xl bg-white border border-[#38251A]/8"
                        >
                          <div className="w-20 h-24 rounded-xl overflow-hidden bg-[#EFE8DC] shrink-0">
                            {img ? (
                              <img src={img} alt={product.name[locale]} className="w-full h-full object-cover" />
                            ) : null}
                          </div>
                          <div className="flex-1 flex flex-col justify-between">
                            <div>
                              <p className="font-medium text-[14px] text-[#38251A]">{product.name[locale]}</p>
                              <p className="text-[12px] text-[#63554A]">
                                {colorway?.name[locale]} · T.{item.size}
                              </p>
                            </div>
                            <div className="flex items-center justify-between pt-2">
                              <div className="inline-flex items-center gap-1 rounded-full bg-[#FAF6EE] border border-[#38251A]/10 px-1 py-0.5">
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.key, -1)}
                                  className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[#EFE8DC] cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="w-6 text-center text-[12.5px] font-medium tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateQty(item.key, 1)}
                                  className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-[#EFE8DC] cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-[13.5px] font-semibold text-[#38251A] tabular-nums">
                                  {formatPrice(unitEur * item.quantity, currency, locale, settings.currencyRates)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onRemoveItem(item.key)}
                                  className="p-1 text-[#63554A] hover:text-red-700 cursor-pointer"
                                  aria-label={locale === 'fr' ? 'Retirer' : 'Remove'}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Promo code input */}
                  <div className="rounded-2xl bg-white border border-[#38251A]/10 p-4 flex flex-col gap-2.5">
                    <label className="flex items-center gap-1.5 text-[12px] font-medium text-[#38251A]">
                      <Tag className="w-3.5 h-3.5 text-[#965A2B]" />
                      <span>{locale === 'fr' ? 'Code promo' : 'Promo code'}</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        placeholder="ASTRANI10"
                        className="flex-1 rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2 text-[13px] font-mono uppercase focus:outline-none focus:border-[#965A2B]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        disabled={checkingPromo}
                        className="px-4 py-2 rounded-xl bg-[#38251A] text-[#FAF6EE] text-[12.5px] font-medium hover:bg-[#965A2B] cursor-pointer"
                      >
                        {locale === 'fr' ? 'Appliquer' : 'Apply'}
                      </button>
                    </div>
                    {promoError && <p className="text-[12px] text-red-700">{promoError}</p>}
                    {appliedPromo && (
                      <p className="text-[12px] text-[#965A2B] font-medium">
                        {appliedPromo.code} appliqué — {appliedPromo.description}
                      </p>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="astrani-checkout-form" onSubmit={handlePlaceOrder} className="space-y-5">
              {!user && (
                <div className="rounded-2xl bg-[#EFE8DC]/70 p-4 space-y-4">
                  <div className="flex items-center justify-between gap-3 text-[12.5px]">
                    <p className="text-[#38251A] leading-snug">
                      {locale === 'fr'
                        ? 'Facultatif : connectez-vous ou créez un compte pour suivre vos commandes.'
                        : 'Optional: sign in or create an account to track your orders.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAuthBox((prev) => !prev)}
                      className="shrink-0 px-3.5 py-2 rounded-full bg-white text-[#38251A] text-[12px] font-medium hover:bg-[#38251A] hover:text-[#FAF6EE] transition-colors cursor-pointer"
                    >
                      {showAuthBox
                        ? locale === 'fr'
                          ? 'Fermer'
                          : 'Close'
                        : locale === 'fr'
                        ? 'Connexion'
                        : 'Sign in'}
                    </button>
                  </div>
                  {showAuthBox && (
                    <div className="pt-2 border-t border-[#38251A]/10">
                      <AuthFormPanel
                        locale={locale}
                        compact
                        onSuccess={() => setShowAuthBox(false)}
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-4">
                <p className="text-[12px] uppercase tracking-[0.14em] text-[#965A2B] font-semibold">
                  {locale === 'fr' ? '1. Zone & adresse de livraison' : '1. Shipping address'}
                </p>
                <label className="flex flex-col gap-2 text-[12.5px]">
                  <span className="font-medium text-[#38251A]">
                    {locale === 'fr' ? 'Zone de livraison' : 'Shipping zone'}
                  </span>
                  <select
                    value={zoneId}
                    onChange={(e) => {
                      const next = e.target.value;
                      setZoneId(next);
                      setZoneInitialized(true);
                      const z = shippingZones.find((sz) => sz.id === next);
                      const firstCode = z?.codes[0] || countryCode;
                      if (z && z.codes[0]) setCountryCode(z.codes[0]);
                      const nextCurrency = currencyForZone(next, firstCode);
                      onCurrencyChange?.(nextCurrency);
                      setPaymentId(
                        next === 'ci' || next === 'west_africa' ? 'cinetpay' : 'stripe'
                      );
                    }}
                    className="w-full rounded-xl border border-[#38251A]/15 bg-white px-3.5 py-2.5 text-[13px]"
                  >
                    {shippingZones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.label[locale]}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                  <input
                    required
                    placeholder={locale === 'fr' ? 'Nom complet' : 'Full name'}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="rounded-xl border border-[#38251A]/15 bg-white px-3.5 py-2.5"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="rounded-xl border border-[#38251A]/15 bg-white px-3.5 py-2.5"
                  />
                  <input
                    required
                    placeholder={locale === 'fr' ? 'Téléphone' : 'Phone'}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="sm:col-span-2 rounded-xl border border-[#38251A]/15 bg-white px-3.5 py-2.5"
                  />
                  <input
                    required
                    placeholder={locale === 'fr' ? 'Adresse postale' : 'Street address'}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="sm:col-span-2 rounded-xl border border-[#38251A]/15 bg-white px-3.5 py-2.5"
                  />
                  <input
                    placeholder={locale === 'fr' ? 'Code postal' : 'Postal code'}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="rounded-xl border border-[#38251A]/15 bg-white px-3.5 py-2.5"
                  />
                  <input
                    required
                    placeholder={locale === 'fr' ? 'Ville' : 'City'}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="rounded-xl border border-[#38251A]/15 bg-white px-3.5 py-2.5"
                  />
                </div>
                <label className="flex items-center gap-2 text-[12.5px] text-[#63554A] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={differentBilling}
                    onChange={(e) => setDifferentBilling(e.target.checked)}
                    className="accent-[#965A2B]"
                  />
                  <span>
                    {locale === 'fr'
                      ? 'Utiliser une adresse de facturation différente'
                      : 'Use a different billing address'}
                  </span>
                </label>

                {differentBilling && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px] pt-1">
                    <input
                      placeholder={locale === 'fr' ? 'Nom / Société' : 'Billing name'}
                      value={billName}
                      onChange={(e) => setBillName(e.target.value)}
                      className="sm:col-span-2 rounded-xl border border-[#38251A]/15 bg-white px-3.5 py-2.5"
                    />
                    <input
                      placeholder={locale === 'fr' ? 'Adresse de facturation' : 'Billing address'}
                      value={billAddress}
                      onChange={(e) => setBillAddress(e.target.value)}
                      className="sm:col-span-2 rounded-xl border border-[#38251A]/15 bg-white px-3.5 py-2.5"
                    />
                    <input
                      placeholder={locale === 'fr' ? 'Code postal' : 'Postal code'}
                      value={billPostal}
                      onChange={(e) => setBillPostal(e.target.value)}
                      className="rounded-xl border border-[#38251A]/15 bg-white px-3.5 py-2.5"
                    />
                    <input
                      placeholder={locale === 'fr' ? 'Ville' : 'City'}
                      value={billCity}
                      onChange={(e) => setBillCity(e.target.value)}
                      className="rounded-xl border border-[#38251A]/15 bg-white px-3.5 py-2.5"
                    />
                    <input
                      placeholder={locale === 'fr' ? 'Code pays (ex. FR)' : 'Country code'}
                      value={billCountry}
                      onChange={(e) => setBillCountry(e.target.value.toUpperCase())}
                      className="rounded-xl border border-[#38251A]/15 bg-white px-3.5 py-2.5"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <p className="text-[12px] uppercase tracking-[0.14em] text-[#965A2B] font-semibold">
                  {locale === 'fr' ? '2. Mode de paiement' : '2. Payment method'}
                </p>
                <div className="grid grid-cols-1 gap-2.5">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const active = paymentId === opt.id;
                    const configured =
                      opt.id === 'stripe'
                        ? gatewayStatus?.stripeConfigured
                        : gatewayStatus?.cinetpayConfigured;
                    return (
                      <div
                        key={opt.id}
                        className={`rounded-2xl transition-colors ${
                          active
                            ? 'bg-[#EFE8DC]/85 ring-1 ring-[#38251A]/25'
                            : 'bg-white hover:bg-[#EFE8DC]/45'
                        }`}
                      >
                        <label className="flex items-start gap-3 px-4 py-3.5 cursor-pointer">
                          <input
                            type="radio"
                            name="payment"
                            checked={active}
                            onChange={() => setPaymentId(opt.id)}
                            className="mt-1 accent-[#38251A]"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[#38251A]">
                                {opt.id === 'stripe' ? (
                                  <CreditCard className="w-4 h-4 text-[#965A2B]" />
                                ) : (
                                  <Smartphone className="w-4 h-4 text-[#965A2B]" />
                                )}
                                {opt.title[locale]}
                              </span>
                              {gatewayStatus && !configured && (
                                <span className="text-[10.5px] font-medium text-[#965A2B] shrink-0">
                                  {locale === 'fr' ? 'Config. requise' : 'Setup required'}
                                </span>
                              )}
                            </div>
                            <p className="text-[12px] text-[#63554A]">{opt.subtitle[locale]}</p>
                            <p className="text-[11px] text-[#965A2B] font-medium">{opt.methods}</p>
                          </div>
                        </label>

                        {opt.id === 'cinetpay' && active && (
                          <div className="px-4 pb-3.5 pt-1 pl-11 space-y-2">
                            <p className="text-[11px] uppercase tracking-[0.12em] text-[#63554A]">
                              {locale === 'fr' ? 'Opérateur préféré' : 'Preferred mobile wallet'}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {CINETPAY_OPERATORS.map((op) => (
                                <button
                                  key={op.id}
                                  type="button"
                                  onClick={() => setMobileOperator(op.id)}
                                  className={`px-3 py-1.5 rounded-full text-[11.5px] font-medium cursor-pointer transition-colors ${
                                    mobileOperator === op.id
                                      ? 'bg-[#38251A] text-[#FAF6EE]'
                                      : 'bg-white text-[#38251A] hover:bg-[#EFE8DC]'
                                  }`}
                                >
                                  {op.label}
                                </button>
                              ))}
                            </div>
                            <p className="text-[11.5px] text-[#63554A] leading-relaxed">
                              {locale === 'fr'
                                ? 'Vous saisirez vos informations de paiement Mobile Money sur la page sécurisée CinetPay à l’étape suivante.'
                                : 'You will enter your Mobile Money payment details on the secure CinetPay page in the next step.'}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <p className="text-[11.5px] text-[#63554A] leading-relaxed">
                {locale === 'fr'
                  ? 'En validant, vous acceptez nos CGV et le traitement de vos données conformément à notre '
                  : 'By confirming, you agree to our Terms of Sale and '}
                <button
                  type="button"
                  onClick={onOpenGDPR}
                  className="underline text-[#965A2B] cursor-pointer"
                >
                  {locale === 'fr' ? 'politique de confidentialité (RGPD)' : 'privacy policy (GDPR)'}
                </button>
                .
              </p>

              {submitError && (
                <p className="text-[12.5px] text-red-700 bg-red-50 rounded-xl px-3 py-2">
                  {submitError}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Footer totals & action */}
        {step !== 'done' && lines.length > 0 && (
          <div className="border-t border-[#38251A]/10 bg-white px-6 py-5 space-y-3">
            <div className="space-y-1 text-[13px]">
              <div className="flex justify-between text-[#63554A]">
                <span>{locale === 'fr' ? 'Sous-total' : 'Subtotal'}</span>
                <span className="tabular-nums text-[#38251A]">
                  {formatPrice(subtotalEur, currency, locale, settings.currencyRates)}
                </span>
              </div>
              {discountEur > 0 && (
                <div className="flex justify-between text-[#965A2B]">
                  <span>{locale === 'fr' ? `Remise (${appliedPromo?.code})` : `Discount`}</span>
                  <span className="tabular-nums">
                    −{formatPrice(discountEur, currency, locale, settings.currencyRates)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#63554A]">
                <span>{locale === 'fr' ? 'Livraison' : 'Shipping'}</span>
                <span className="tabular-nums text-[#38251A]">
                  {shippingEur === 0
                    ? locale === 'fr'
                      ? 'Offerte'
                      : 'Free'
                    : formatPrice(shippingEur, currency, locale, settings.currencyRates)}
                </span>
              </div>
              <div className="flex justify-between text-[16px] font-semibold text-[#38251A] pt-2 border-t border-[#38251A]/8">
                <span>Total ({incoterm})</span>
                <span className="tabular-nums">
                  {formatPrice(totalEur, currency, locale, settings.currencyRates)}
                </span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[14px] font-medium hover:bg-[#965A2B] transition-colors cursor-pointer"
              >
                {locale === 'fr' ? 'Passer à la commande' : 'Proceed to checkout'}
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3 rounded-full border border-[#38251A]/15 text-[13px] text-[#38251A] hover:bg-[#EFE8DC] cursor-pointer"
                >
                  {locale === 'fr' ? 'Retour' : 'Back'}
                </button>
                <button
                  type="submit"
                  form="astrani-checkout-form"
                  disabled={submitting}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13.5px] font-medium hover:bg-[#965A2B] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {submitting
                      ? locale === 'fr'
                        ? 'Validation…'
                        : 'Processing…'
                      : locale === 'fr'
                      ? 'Confirmer & payer'
                      : 'Confirm & pay'}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
