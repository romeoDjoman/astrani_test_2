import { useState } from 'react';
import { Check, Copy, Tag } from 'lucide-react';
import {
  Currency,
  Locale,
  Product,
  PromotionCampaign,
} from '../types/astrani';
import { ProductCard } from './ProductCard';
import { useAuth } from '../context/AuthContext';
import { Reveal } from './Reveal';

interface PromotionsViewProps {
  locale: Locale;
  currency: Currency;
  fxRates: Record<Currency, number>;
  promotions: PromotionCampaign[];
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function PromotionsView({
  locale,
  currency,
  fxRates,
  promotions,
  products,
  onSelectProduct,
  onQuickAdd,
}: PromotionsViewProps) {
  const { favorites, toggleFavorite } = useAuth();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const activeCampaigns = promotions.filter((p) => p.isActive);
  const saleProducts = products.filter(
    (p) => p.salePriceEur && p.salePriceEur > 0 && p.salePriceEur < p.priceEur
  );

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2200);
  };

  return (
    <section className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10 py-14 space-y-14 animate-page-reveal">
      <div className="max-w-2xl space-y-3">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#965A2B] font-semibold">
          {locale === 'fr' ? 'Offres & Éditions Privilège' : 'Offers & Private Editions'}
        </p>
        <h1 className="font-display text-[38px] sm:text-[46px] leading-[1.08] text-[#38251A]">
          {locale === 'fr'
            ? 'Promotions en cours & prix lancement.'
            : 'Current promotions & launch pricing.'}
        </h1>
        <p className="text-[15px] text-[#63554A] leading-relaxed">
          {locale === 'fr'
            ? 'Copiez un code privilège pour l’appliquer directement dans votre panier lors du paiement.'
            : 'Copy any privilege code below to apply it directly inside your bag at checkout.'}
        </p>
      </div>

      {activeCampaigns.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {activeCampaigns.map((camp, idx) => (
            <Reveal key={camp.id} variant="fade-up" delay={idx}>
              <article
                className="h-full bg-cream-soft rounded-3xl border border-transparent overflow-hidden flex flex-col sm:flex-row hover:bg-bone/65 transition-colors duration-200"
              >
              {camp.imageUrl && (
                <div className="sm:w-2/5 aspect-[4/3] sm:aspect-auto bg-[#EFE8DC] shrink-0">
                  <img
                    src={camp.imageUrl}
                    alt={camp.title[locale]}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-6 sm:p-8 flex flex-col justify-between gap-5 flex-1">
                <div className="space-y-2.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] font-semibold text-[#965A2B]">
                    <Tag className="w-3.5 h-3.5" />
                    {camp.badge[locale]}
                  </span>
                  <h2 className="font-display text-[24px] leading-snug text-[#38251A]">
                    {camp.title[locale]}
                  </h2>
                  <p className="text-[14px] text-[#63554A] leading-relaxed">
                    {camp.description[locale]}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#38251A]/8">
                  {camp.promoCode && (
                    <button
                      type="button"
                      onClick={() => handleCopy(camp.promoCode!)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] text-[12.5px] font-mono tracking-wider hover:bg-[#965A2B] transition-colors cursor-pointer"
                    >
                      <span>{camp.promoCode}</span>
                      {copiedCode === camp.promoCode ? (
                        <Check className="w-3.5 h-3.5 text-[#D9B24C]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                  {camp.endDate && (
                    <span className="text-[12px] text-[#63554A]">
                      {locale === 'fr' ? 'Jusqu’au ' : 'Valid until '}
                      {new Date(camp.endDate).toLocaleDateString(
                        locale === 'fr' ? 'fr-FR' : 'en-GB'
                      )}
                    </span>
                  )}
                </div>
              </div>
            </article>
            </Reveal>
          ))}
        </div>
      )}

      {saleProducts.length > 0 && (
        <div className="space-y-6 pt-4">
          <div className="flex items-end justify-between border-b border-[#38251A]/10 pb-4">
            <div>
              <h2 className="font-display text-[28px] text-[#38251A]">
                {locale === 'fr' ? 'Pièces à prix privilège' : 'Special price pieces'}
              </h2>
              <p className="text-[13.5px] text-[#63554A]">
                {saleProducts.length}{' '}
                {locale === 'fr' ? 'modèle(s) sélectionné(s)' : 'selected piece(s)'}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {saleProducts.map((product, idx) => (
              <Reveal key={product.id} variant="fade-up" delay={idx % 3}>
                <ProductCard
                  product={product}
                  locale={locale}
                  currency={currency}
                  fxRates={fxRates}
                  isFavorite={favorites.includes(product.id)}
                  onToggleFavorite={(id) => toggleFavorite(id)}
                  onSelect={onSelectProduct}
                  onQuickAdd={onQuickAdd}
                />
              </Reveal>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
