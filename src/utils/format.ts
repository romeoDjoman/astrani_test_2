import { Currency, Locale, OrderStatus, Product, ProductCategory, WarehouseMode } from '../types/astrani';

/**
 * Taux de parité officiel BCEAO : 1 EUR = 655,957 XOF (parité fixe).
 * Taux USD/GBP modifiables en back-office et synchronisés dans Firestore.
 */
export const FX_RATES: Record<Currency, number> = {
  EUR: 1,
  XOF: 655.957,
  USD: 1.09,
  GBP: 0.85,
};

export function convertFromEur(
  amountEur: number,
  currency: Currency,
  rates: Record<Currency, number> = FX_RATES
): number {
  const rate = rates[currency] ?? FX_RATES[currency];
  const raw = amountEur * rate;
  if (currency === 'XOF') {
    return Math.round(raw / 500) * 500;
  }
  return Math.round(raw * 100) / 100;
}

export function formatPrice(
  amountEur: number,
  currency: Currency,
  locale: Locale,
  rates: Record<Currency, number> = FX_RATES
): string {
  const converted = convertFromEur(amountEur, currency, rates);
  const intlLocale = locale === 'fr' ? 'fr-FR' : 'en-GB';

  if (currency === 'XOF') {
    return `${new Intl.NumberFormat(intlLocale, {
      maximumFractionDigits: 0,
    }).format(converted)} FCFA`;
  }

  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
    minimumFractionDigits: converted % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(converted);
}

export function getEffectivePriceEur(product: Product): number {
  if (product.salePriceEur && product.salePriceEur > 0 && product.salePriceEur < product.priceEur) {
    return product.salePriceEur;
  }
  return product.priceEur;
}

export const CATEGORY_LABELS: Record<ProductCategory, { fr: string; en: string }> = {
  mocassins: { fr: 'Mocassins', en: 'Loafers' },
  richelieus: { fr: 'Richelieus', en: 'Oxfords' },
  bottes: { fr: 'Bottes', en: 'Boots' },
  escarpins: { fr: 'Escarpins', en: 'Pumps' },
  sandales: { fr: 'Sandales', en: 'Sandals' },
  sacs_accessoires: { fr: 'Sacs & accessoires', en: 'Bags & accessories' },
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, { fr: string; en: string }> = {
  pending: { fr: 'En attente', en: 'Pending' },
  paid: { fr: 'Payée', en: 'Paid' },
  preparing: { fr: 'En préparation', en: 'Preparing' },
  shipped: { fr: 'Expédiée', en: 'Shipped' },
  delivered: { fr: 'Livrée', en: 'Delivered' },
  cancelled: { fr: 'Annulée', en: 'Cancelled' },
};

export const WAREHOUSE_LABELS: Record<
  WarehouseMode,
  { title: { fr: string; en: string }; subtitle: { fr: string; en: string }; badge: { fr: string; en: string } }
> = {
  abidjan: {
    title: { fr: 'Atelier Abidjan (Côte d’Ivoire)', en: 'Abidjan Atelier (Côte d’Ivoire)' },
    subtitle: {
      fr: 'Expédition internationale directe via transporteur express (DHL / Chronopost).',
      en: 'Direct international dispatch via express courier (DHL / Chronopost).',
    },
    badge: { fr: 'Stock CI direct', en: 'Direct CI stock' },
  },
  europe_hub: {
    title: { fr: 'Hub Européen — France (3PL configurable)', en: 'European Hub — France (configurable 3PL)' },
    subtitle: {
      fr: 'Expédition intra-UE sans formalités douanières pour les clients français et européens.',
      en: 'Intra-EU dispatch with no customs clearance for French and European clients.',
    },
    badge: { fr: 'Hub UE actif', en: 'EU hub active' },
  },
  hybrid: {
    title: { fr: 'Double stock hybride (Abidjan + France)', en: 'Hybrid dual stock (Abidjan + France)' },
    subtitle: {
      fr: 'Les commandes UE partent du Hub Europe ; l’Afrique de l’Ouest part d’Abidjan.',
      en: 'EU orders dispatch from the European Hub; West Africa orders dispatch from Abidjan.',
    },
    badge: { fr: 'Routage intelligent', en: 'Smart routing' },
  },
};

export function computeTaxAndIncoterm(
  subtotalEur: number,
  zoneId: string,
  warehouseMode: WarehouseMode,
  vatRate: number
): { incoterm: 'DDP' | 'IOSS' | 'DAP' | 'LOCAL'; vatIncludedEur: number; dutyEstimateEur: number } {
  const isLocalCI = zoneId === 'ci';
  const isWaemu = zoneId === 'west_africa';
  const isEU = zoneId === 'france' || zoneId === 'eu';

  if (isLocalCI) {
    return {
      incoterm: 'LOCAL',
      vatIncludedEur: Math.round((subtotalEur - subtotalEur / 1.18) * 100) / 100,
      dutyEstimateEur: 0,
    };
  }

  if (isEU && (warehouseMode === 'europe_hub' || warehouseMode === 'hybrid')) {
    return {
      incoterm: 'DDP',
      vatIncludedEur: Math.round((subtotalEur - subtotalEur / (1 + vatRate)) * 100) / 100,
      dutyEstimateEur: 0,
    };
  }

  if (isEU && subtotalEur <= 150) {
    return {
      incoterm: 'IOSS',
      vatIncludedEur: Math.round((subtotalEur - subtotalEur / (1 + vatRate)) * 100) / 100,
      dutyEstimateEur: 0,
    };
  }

  if (isWaemu) {
    return {
      incoterm: 'DAP',
      vatIncludedEur: 0,
      dutyEstimateEur: 0,
    };
  }

  return {
    incoterm: 'DAP',
    vatIncludedEur: 0,
    dutyEstimateEur: Math.round(subtotalEur * 0.08 * 100) / 100,
  };
}

export const DEFAULT_WHATSAPP_NUMBER = '+2250778098710';
export const DEFAULT_WHATSAPP_DISPLAY = '+225 07 78 09 87 10';
export const DEFAULT_WHATSAPP_TEMPLATE =
  'Bonjour ASTRANI, je souhaite commander le produit suivant : {product}, référence {reference}, taille {size}, couleur {color}, au prix de {price}. Pourriez-vous me renseigner sur sa disponibilité ? {url}';

export function formatWhatsAppMessage(
  template: string,
  vars: { product: string; reference: string; size: string; color: string; price: string; url?: string }
): string {
  return template
    .replaceAll('{product}', vars.product)
    .replaceAll('{reference}', vars.reference)
    .replaceAll('{size}', vars.size)
    .replaceAll('{color}', vars.color)
    .replaceAll('{price}', vars.price)
    .replaceAll('{url}', vars.url || (typeof window !== 'undefined' ? window.location.href : ''));
}

export function buildWhatsAppUrl(message: string, phoneNumber: string = DEFAULT_WHATSAPP_NUMBER): string {
  const cleanPhone = phoneNumber.replace(/[^0-9]/g, '') || '2250778098710';
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function formatPhoneDisplay(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits || digits === '2250778098710' || digits === '33627049985' || digits === '33627048985') {
    return DEFAULT_WHATSAPP_DISPLAY;
  }
  return raw;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

export function safeId(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `id_${Date.now()}`;
}

export function generateOrderRef(): string {
  const now = new Date();
  const yr = now.getFullYear();
  const rand = Math.floor(1000 + Math.random() * 8999);
  return `ASTR-${yr}-${rand}`;
}

export function generateTrackingCode(countryCode: string): string {
  const rand = Math.floor(100000 + Math.random() * 899999);
  return `AST${countryCode.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) || 'FR'}${rand}`;
}
