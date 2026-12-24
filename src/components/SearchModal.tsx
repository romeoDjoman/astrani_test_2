import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Currency, Locale, Product, ProductCategory } from '../types/astrani';
import { CATEGORY_LABELS, formatPrice, getEffectivePriceEur } from '../utils/format';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  locale: Locale;
  currency: Currency;
  fxRates: Record<Currency, number>;
  onSelectProduct: (product: Product) => void;
}

export function SearchModal({
  isOpen,
  onClose,
  products,
  locale,
  currency,
  fxRates,
  onSelectProduct,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(true);
  const [category, setCategory] = useState<'all' | ProductCategory>('all');
  const [minPriceEur, setMinPriceEur] = useState('');
  const [maxPriceEur, setMaxPriceEur] = useState('');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');

  const allSizes = useMemo(
    () => Array.from(new Set(products.flatMap((p) => p.sizes))).sort(),
    [products]
  );

  const allColors = useMemo(
    () => Array.from(new Set(products.flatMap((p) => p.colorways.map((c) => c.name[locale])))),
    [products, locale]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = minPriceEur ? Number(minPriceEur) : null;
    const max = maxPriceEur ? Number(maxPriceEur) : null;
    return products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      const eff = getEffectivePriceEur(p);
      if (min !== null && !isNaN(min) && eff < min) return false;
      if (max !== null && !isNaN(max) && eff > max) return false;
      if (size && !p.sizes.includes(size)) return false;
      if (color && !p.colorways.some((c) => c.name[locale] === color)) return false;
      if (q) {
        const hay = `${p.name.fr} ${p.name.en} ${p.subtitle.fr} ${p.subtitle.en} ${p.sku} ${p.collection}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, query, category, minPriceEur, maxPriceEur, size, color, locale]);

  if (!isOpen) return null;

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-start justify-center bg-[#241913]/45 backdrop-blur-sm p-4 sm:pt-16 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'fr' ? 'Recherche avancée' : 'Advanced search'}
    >
      <div
        className="animate-modal-in w-full max-w-[820px] bg-[#FCF9F4] rounded-3xl border border-[#38251A]/10 shadow-[0_32px_80px_-24px_rgba(36,25,19,0.38)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 flex items-center gap-3 border-b border-[#38251A]/8 bg-[#FAF6EE]">
          <Search className="w-5 h-5 text-[#965A2B] shrink-0" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              locale === 'fr'
                ? 'Rechercher un mocassin, escarpin, sac, référence...'
                : 'Search loafer, pump, bag, SKU...'
            }
            className="flex-1 bg-transparent text-[15px] text-[#241913] placeholder:text-[#8E7F72] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium bg-[#EFE8DC] text-[#38251A] hover:bg-[#E4D9C7] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{locale === 'fr' ? 'Filtres' : 'Filters'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={locale === 'fr' ? 'Fermer' : 'Close'}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#63554A] hover:bg-[#EFE8DC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {showFilters && (
          <div className="px-6 py-4 bg-[#F5F0E6]/70 border-b border-[#38251A]/8 grid grid-cols-2 sm:grid-cols-5 gap-3 text-[12px]">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'all' | ProductCategory)}
              className="rounded-xl border border-[#38251A]/12 bg-white px-3 py-2 text-[#241913] focus:outline-none focus:border-[#965A2B]"
            >
              <option value="all">{locale === 'fr' ? 'Catégorie : Toutes' : 'Category: All'}</option>
              {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((cat) => (
                <option key={cat} value={cat}>{CATEGORY_LABELS[cat][locale]}</option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              value={minPriceEur}
              onChange={(e) => setMinPriceEur(e.target.value)}
              placeholder={locale === 'fr' ? 'Prix min (€)' : 'Min price (€)'}
              className="rounded-xl border border-[#38251A]/12 bg-white px-3 py-2 tabular-nums focus:outline-none focus:border-[#965A2B]"
            />
            <input
              type="number"
              min={0}
              value={maxPriceEur}
              onChange={(e) => setMaxPriceEur(e.target.value)}
              placeholder={locale === 'fr' ? 'Prix max (€)' : 'Max price (€)'}
              className="rounded-xl border border-[#38251A]/12 bg-white px-3 py-2 tabular-nums focus:outline-none focus:border-[#965A2B]"
            />
            <select
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="rounded-xl border border-[#38251A]/12 bg-white px-3 py-2 text-[#241913] focus:outline-none focus:border-[#965A2B]"
            >
              <option value="">{locale === 'fr' ? 'Pointure : Toutes' : 'Size: All'}</option>
              {allSizes.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="rounded-xl border border-[#38251A]/12 bg-white px-3 py-2 text-[#241913] focus:outline-none focus:border-[#965A2B]"
            >
              <option value="">{locale === 'fr' ? 'Couleur : Toutes' : 'Color: All'}</option>
              {allColors.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        )}

        <div className="p-6 max-h-[60vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-4 text-[12px] text-[#63554A]">
            <span>
              {results.length} {locale === 'fr' ? 'modèle(s) trouvé(s)' : 'model(s) found'}
            </span>
            {(query || category !== 'all' || minPriceEur || maxPriceEur || size || color) && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                  setMinPriceEur('');
                  setMaxPriceEur('');
                  setSize('');
                  setColor('');
                }}
                className="text-[#965A2B] hover:underline cursor-pointer"
              >
                {locale === 'fr' ? 'Réinitialiser' : 'Reset'}
              </button>
            )}
          </div>

          {results.length === 0 ? (
            <p className="py-12 text-center font-serif text-[20px] text-[#63554A]">
              {locale === 'fr' ? 'Aucune création ne correspond à votre recherche.' : 'No pieces match your search.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {results.map((product) => {
                const eff = getEffectivePriceEur(product);
                const hasSale = eff < product.priceEur;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      onSelectProduct(product);
                      onClose();
                    }}
                    className="flex items-center gap-3.5 p-2.5 rounded-2xl bg-cream-soft border border-transparent hover:border-[#965A2B]/40 hover: transition-all text-left cursor-pointer"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#EFE8DC] shrink-0">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name[locale]}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-mono text-[9px] text-[#63554A] px-1 text-center">
                          {product.sku}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] text-[#965A2B]">{CATEGORY_LABELS[product.category][locale]}</div>
                      <div className="text-[14px] font-semibold text-[#241913] truncate">{product.name[locale]}</div>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="text-[13px] font-medium tabular-nums text-[#38251A]">
                          {formatPrice(eff, currency, locale, fxRates)}
                        </span>
                        {hasSale && (
                          <span className="text-[11px] line-through tabular-nums text-[#8E7F72]">
                            {formatPrice(product.priceEur, currency, locale, fxRates)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
