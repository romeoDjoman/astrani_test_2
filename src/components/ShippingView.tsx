import { useState } from 'react';
import { FileText, PackageSearch, Truck } from 'lucide-react';
import {
  Currency,
  Locale,
  OrderRecord,
  ShippingZoneConfig,
  WarehouseMode,
} from '../types/astrani';
import {
  formatPrice,
  ORDER_STATUS_LABELS,
  WAREHOUSE_LABELS,
} from '../utils/format';
import { Reveal } from './Reveal';

interface ShippingViewProps {
  locale: Locale;
  currency: Currency;
  fxRates: Record<Currency, number>;
  warehouseMode: WarehouseMode;
  shippingZones: ShippingZoneConfig[];
  orders: OrderRecord[];
  onOpenInvoice: (order: OrderRecord) => void;
}

export function ShippingView({
  locale,
  currency,
  fxRates,
  warehouseMode,
  shippingZones,
  orders,
  onOpenInvoice,
}: ShippingViewProps) {
  const [simMode, setSimMode] = useState<WarehouseMode>(warehouseMode);
  const [refInput, setRefInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [foundOrder, setFoundOrder] = useState<OrderRecord | null | undefined>(undefined);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const ref = refInput.trim().toUpperCase();
    const em = emailInput.trim().toLowerCase();
    const match = orders.find(
      (o) =>
        (o.reference.toUpperCase() === ref || o.trackingCode.toUpperCase() === ref) &&
        (!em || o.customerEmail.toLowerCase() === em)
    );
    setFoundOrder(match || null);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-14 space-y-14 animate-page-reveal">
      <header className="max-w-2xl space-y-3">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#965A2B] font-semibold">
          {locale === 'fr' ? 'Logistique Internationale' : 'International Logistics'}
        </p>
        <h1 className="font-display text-[38px] sm:text-[46px] leading-tight text-[#38251A]">
          {locale === 'fr'
            ? 'Expéditions, douanes & suivi de commande.'
            : 'Shipping, customs & order tracking.'}
        </h1>
        <p className="text-[15px] text-[#63554A] leading-relaxed">
          {locale === 'fr'
            ? 'Notre architecture logistique est configurable : expédition directe depuis Abidjan, hub européen en France ou routage hybride intelligent.'
            : 'Our logistics architecture is configurable: direct Abidjan dispatch, European 3PL hub in France, or hybrid smart routing.'}
        </p>
      </header>

      {/* Warehouse simulator */}
      <div className="bg-cream-soft rounded-3xl border border-transparent p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-[#38251A]">
            <Truck className="w-5 h-5 text-[#965A2B]" />
            <h2 className="font-display text-[22px]">
              {locale === 'fr' ? 'Simulateur de zones & tarifs' : 'Zone & fee simulator'}
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['abidjan', 'europe_hub', 'hybrid'] as WarehouseMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setSimMode(mode)}
                className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-colors cursor-pointer ${
                  simMode === mode
                    ? 'bg-[#38251A] text-[#FAF6EE]'
                    : 'bg-[#FAF6EE] text-[#63554A] hover:text-[#38251A]'
                }`}
              >
                {WAREHOUSE_LABELS[mode].badge[locale]}
              </button>
            ))}
          </div>
        </div>

        <div key={simMode} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {shippingZones.map((zone, idx) => {
            const fromEu =
              simMode === 'europe_hub' ||
              (simMode === 'hybrid' &&
                (zone.id === 'france' || zone.id === 'eu' || zone.id === 'europe_non_eu'));
            const fee = fromEu ? zone.feeFromEuEur : zone.feeFromAbidjanEur;
            const eta = fromEu ? zone.etaFromEu[locale] : zone.etaFromAbidjan[locale];
            const carrier = fromEu ? zone.carrierFromEu : zone.carrierFromAbidjan;

            return (
              <Reveal key={zone.id} variant="fade-up" delay={idx % 3} className="animate-filter-card">
                <div className="h-full rounded-2xl bg-cream border border-transparent p-5 space-y-2.5 hover:bg-bone/65 transition-colors duration-200">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-[14.5px] text-[#38251A]">
                    {zone.label[locale]}
                  </h3>
                  <span className="font-mono text-[13px] font-semibold text-[#965A2B] whitespace-nowrap">
                    {fee === 0
                      ? locale === 'fr'
                        ? 'Offerte'
                        : 'Free'
                      : formatPrice(fee, currency, locale, fxRates)}
                  </span>
                </div>
                <p className="text-[12px] text-[#63554A]">{zone.countries[locale]}</p>
                <div className="pt-1 space-y-1 text-[12px] text-[#38251A]">
                  <p>
                    <span className="text-[#63554A]">
                      {locale === 'fr' ? 'Transporteur :' : 'Carrier:'}
                    </span>{' '}
                    {carrier}
                  </p>
                  <p>
                    <span className="text-[#63554A]">{locale === 'fr' ? 'Délai :' : 'ETA:'}</span>{' '}
                    {eta}
                  </p>
                  <p>
                    <span className="text-[#63554A]">
                      {locale === 'fr' ? 'Offerte dès :' : 'Free from:'}
                    </span>{' '}
                    {formatPrice(zone.freeThresholdEur, currency, locale, fxRates)}
                  </p>
                </div>
                <p className="text-[11.5px] text-[#63554A] pt-1 border-t border-[#38251A]/8 leading-relaxed">
                  {zone.customsRegime[locale]}
                </p>
              </div>
              </Reveal>
            );
          })}
        </div>
      </div>

      {/* Order tracking lookup */}
      <Reveal variant="fade-up">
      <div className="bg-cream-soft rounded-3xl border border-transparent p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2.5 text-[#38251A]">
          <PackageSearch className="w-5 h-5 text-[#965A2B]" />
          <h2 className="font-display text-[22px]">
            {locale === 'fr' ? 'Suivre une commande' : 'Track an order'}
          </h2>
        </div>

        <form onSubmit={handleLookup} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            placeholder={locale === 'fr' ? 'Référence ou N° de suivi' : 'Reference or tracking code'}
            value={refInput}
            onChange={(e) => setRefInput(e.target.value)}
            className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-4 py-2.5 text-[13.5px] font-mono uppercase"
          />
          <input
            type="email"
            placeholder={locale === 'fr' ? 'Email de la commande (optionnel)' : 'Order email (optional)'}
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-4 py-2.5 text-[13.5px]"
          />
          <button
            type="submit"
            className="px-6 py-2.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13.5px] font-medium hover:bg-[#965A2B] transition-colors cursor-pointer"
          >
            {locale === 'fr' ? 'Rechercher' : 'Locate order'}
          </button>
        </form>

        {foundOrder === null && (
          <p className="text-[13.5px] text-[#965A2B]">
            {locale === 'fr'
              ? 'Aucune commande trouvée dans votre session pour cette référence. Connectez-vous dans Mon compte pour consulter votre historique complet.'
              : 'No matching order found in your current session. Sign in under Account to view your full history.'}
          </p>
        )}

        {foundOrder && (
          <div className="rounded-2xl bg-cream border border-transparent p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[15px] font-semibold text-[#38251A]">
                  {foundOrder.reference} · {foundOrder.trackingCode}
                </p>
                <p className="text-[13px] text-[#63554A]">
                  {foundOrder.city} ({foundOrder.countryCode}) ·{' '}
                  {ORDER_STATUS_LABELS[foundOrder.status][locale]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenInvoice(foundOrder)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] text-[12.5px] font-medium hover:bg-[#965A2B] cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{locale === 'fr' ? 'Facture' : 'Invoice'}</span>
              </button>
            </div>
            {foundOrder.statusHistory && foundOrder.statusHistory.length > 0 && (
              <ol className="space-y-2 border-l-2 border-[#965A2B]/35 pl-4 text-[13px]">
                {foundOrder.statusHistory.map((h, i) => (
                  <li key={i} className="space-y-0.5">
                    <p className="font-medium text-[#38251A]">
                      {ORDER_STATUS_LABELS[h.status][locale]}
                    </p>
                    <p className="text-[12px] text-[#63554A]">
                      {new Date(h.at).toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-GB')}
                      {h.note ? ` — ${h.note}` : ''}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
      </Reveal>
    </div>
  );
}
