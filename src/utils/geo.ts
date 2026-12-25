import { Currency, Locale, ShippingZoneConfig } from '../types/astrani';

/** Pays africains utilisant le franc CFA (zones UEMOA et CEMAC) */
export const CFA_COUNTRIES = new Set([
  'CI', // Côte d'Ivoire
  'SN', // Sénégal
  'ML', // Mali
  'BF', // Burkina Faso
  'TG', // Togo
  'BJ', // Bénin
  'NE', // Niger
  'GW', // Guinée-Bissau
  'CM', // Cameroun
  'GA', // Gabon
  'CG', // Congo
  'TD', // Tchad
  'CF', // Centrafrique
  'GQ', // Guinée équatoriale
]);

/** Pays de la zone Euro et pays européens facturés en EUR */
export const EURO_COUNTRIES = new Set([
  'FR', 'MC', 'BE', 'DE', 'ES', 'IT', 'NL', 'LU', 'PT', 'AT',
  'IE', 'FI', 'GR', 'EE', 'LV', 'LT', 'SK', 'SI', 'CY', 'MT', 'HR',
  'CH', 'NO', 'SE', 'DK', 'PL', 'CZ', 'HU', 'RO', 'BG',
  'AD', 'SM', 'VA', 'RE', 'GP', 'MQ', 'GF', 'YT', 'PM', 'BL', 'MF',
  'MA', 'TN', 'DZ',
]);

/** Pays majoritairement francophones */
export const FRANCOPHONE_COUNTRIES = new Set([
  ...CFA_COUNTRIES,
  'FR', 'MC', 'BE', 'LU', 'CH',
  'CD', 'GN', 'MG', 'BI', 'RW', 'DJ', 'KM', 'SC', 'MU',
  'MA', 'TN', 'DZ', 'HT',
  'RE', 'GP', 'MQ', 'GF', 'YT', 'PM', 'BL', 'MF', 'NC', 'PF', 'WF',
]);

/** Correspondance fuseau horaire IANA -> code pays ISO (repli fiable côté client) */
const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  'Africa/Abidjan': 'CI',
  'Africa/Dakar': 'SN',
  'Africa/Bamako': 'ML',
  'Africa/Ouagadougou': 'BF',
  'Africa/Lome': 'TG',
  'Africa/Porto-Novo': 'BJ',
  'Africa/Niamey': 'NE',
  'Africa/Bissau': 'GW',
  'Africa/Douala': 'CM',
  'Africa/Libreville': 'GA',
  'Africa/Brazzaville': 'CG',
  'Africa/Ndjamena': 'TD',
  'Africa/Bangui': 'CF',
  'Africa/Malabo': 'GQ',
  'Africa/Kinshasa': 'CD',
  'Africa/Lubumbashi': 'CD',
  'Africa/Conakry': 'GN',
  'Africa/Casablanca': 'MA',
  'Africa/Tunis': 'TN',
  'Africa/Algiers': 'DZ',
  'Africa/Lagos': 'NG',
  'Africa/Accra': 'GH',
  'Africa/Johannesburg': 'ZA',
  'Africa/Nairobi': 'KE',
  'Africa/Cairo': 'EG',
  'Europe/Paris': 'FR',
  'Europe/Monaco': 'MC',
  'Europe/Brussels': 'BE',
  'Europe/Luxembourg': 'LU',
  'Europe/Zurich': 'CH',
  'Europe/Berlin': 'DE',
  'Europe/Madrid': 'ES',
  'Europe/Rome': 'IT',
  'Europe/Amsterdam': 'NL',
  'Europe/Lisbon': 'PT',
  'Europe/Vienna': 'AT',
  'Europe/Dublin': 'IE',
  'Europe/London': 'GB',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Phoenix': 'US',
  'America/Toronto': 'CA',
  'America/Montreal': 'CA',
  'America/Vancouver': 'CA',
  'America/Guadeloupe': 'GP',
  'America/Martinique': 'MQ',
  'America/Cayenne': 'GF',
  'Indian/Reunion': 'RE',
  'Asia/Dubai': 'AE',
};

export function currencyForCountry(countryCode: string | null | undefined): Currency {
  const code = (countryCode || '').trim().toUpperCase();
  if (!code) return 'EUR';
  if (CFA_COUNTRIES.has(code)) return 'XOF';
  if (code === 'GB') return 'GBP';
  if (EURO_COUNTRIES.has(code)) return 'EUR';
  return 'USD';
}

export function localeForCountry(
  countryCode: string | null | undefined,
  browserLang?: string | null
): Locale {
  const code = (countryCode || '').trim().toUpperCase();
  if (code && FRANCOPHONE_COUNTRIES.has(code)) return 'fr';
  const lang = (browserLang || '').toLowerCase();
  if (lang.startsWith('fr')) return 'fr';
  if (code && !FRANCOPHONE_COUNTRIES.has(code)) return 'en';
  if (lang.startsWith('en')) return 'en';
  return 'fr';
}

export function inferClientCountry(): { countryCode: string | null; browserLang: string | null } {
  if (typeof window === 'undefined') {
    return { countryCode: null, browserLang: null };
  }
  const browserLang = navigator.language || navigator.languages?.[0] || null;
  let countryCode: string | null = null;

  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_TO_COUNTRY[tz]) {
      countryCode = TIMEZONE_TO_COUNTRY[tz];
    }
  } catch {
    // Ignore Intl errors
  }

  if (!countryCode && browserLang) {
    const parts = browserLang.split(/[-_]/);
    if (parts.length >= 2 && /^[a-zA-Z]{2}$/.test(parts[1])) {
      countryCode = parts[1].toUpperCase();
    }
  }

  return { countryCode, browserLang };
}

export function getZoneIdForCountry(
  countryCode: string | null | undefined,
  shippingZones: ShippingZoneConfig[]
): string {
  const code = (countryCode || '').trim().toUpperCase();
  if (code) {
    if (code === 'CI' && shippingZones.some((z) => z.id === 'ci')) return 'ci';
    if (CFA_COUNTRIES.has(code) && shippingZones.some((z) => z.id === 'west_africa')) {
      return 'west_africa';
    }
    const matched = shippingZones.find((z) => z.codes.map((c) => c.toUpperCase()).includes(code));
    if (matched) return matched.id;
    if (EURO_COUNTRIES.has(code) && shippingZones.some((z) => z.id === 'eu')) return 'eu';
    if (shippingZones.some((z) => z.id === 'international')) return 'international';
  }
  return shippingZones[0]?.id || 'france';
}

export function currencyForZone(zoneId: string, countryCode?: string): Currency {
  if (zoneId === 'ci' || zoneId === 'west_africa') return 'XOF';
  if (zoneId === 'france' || zoneId === 'eu') return 'EUR';
  if (zoneId === 'europe_non_eu') {
    return (countryCode || '').toUpperCase() === 'GB' ? 'GBP' : 'EUR';
  }
  if (countryCode && CFA_COUNTRIES.has(countryCode.toUpperCase())) return 'XOF';
  if (countryCode && EURO_COUNTRIES.has(countryCode.toUpperCase())) return 'EUR';
  return 'USD';
}
