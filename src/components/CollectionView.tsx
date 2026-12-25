import { useMemo, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  Currency,
  GenderFilter,
  Locale,
  Product,
  ProductCategory,
} from '../types/astrani';
import { CATEGORY_LABELS, getEffectivePriceEur } from '../utils/format';
import { ProductCard } from './ProductCard';
import { Reveal } from './Reveal';

type SortMode = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

interface CollectionViewProps {
  products: Product[];
  locale: Locale;
  currency: Currency;
  fxRates: Record<Currency, number>;
  genderFilter: GenderFilter;
  onGenderFilterChange: (gender: GenderFilter) => void;
  favorites: string[];
  onToggleFavorite: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function CollectionView({
  products,
  locale,
  currency,
  fxRates,
  genderFilter,
  onGenderFilterChange,
  favorites,
  onToggleFavorite,
  onSelectProduct,
  onQuickAdd,
}: CollectionViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [query, setQuery] = useState('');

  const availableCategories = useMemo(() => {
    const present = new Set(products.map((p) => p.category));
    return (Object.keys(CATEGORY_LABELS) as ProductCategory[]).filter((c) => present.has(c));
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (genderFilter === 'homme' && p.gender !== 'homme' && p.gender !== 'unisex') return false;
      if (genderFilter === 'femme' && p.gender !== 'femme' && p.gender !== 'unisex') return false;
      if (genderFilter === 'unisex' && p.gender !== 'unisex') return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (q) {
        const hay = `${p.name[locale]} ${p.subtitle[locale]} ${p.sku} ${p.collection}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortMode === 'price-asc') {
      sorted.sort((a, b) => getEffectivePriceEur(a) - getEffectivePriceEur(b));
    } else if (sortMode === 'price-desc') {
      sorted.sort((a, b) => getEffectivePriceEur(b) - getEffectivePriceEur(a));
    } else if (sortMode === 'name-asc') {
      sorted.sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale));
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return sorted;
  }, [products, genderFilter, categoryFilter, query, locale, sortMode]);

  const headingByGender: Record<GenderFilter, { fr: string; en: string }> = {
    all: { fr: 'Toute la Collection', en: 'All Collection' },
    homme: { fr: 'Collection Homme', en: "Men's Collection" },
    femme: { fr: 'Collection Femme', en: "Women's Collection" },
    unisex: { fr: 'Collection Mixte', en: 'Unisex Collection' },
  };

  const hasActiveFilters =
    genderFilter !== 'all' || categoryFilter !== 'all' || query.trim().length > 0;

  const resetFilters = () => {
    onGenderFilterChange('all');
    setCategoryFilter('all');
    setQuery('');
    setSortMode('featured');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8 animate-page-reveal">
      {/* Editorial Header Card matching homepage soft rounded aesthetic */}
      <Reveal variant="fade-up">
        <header className="rounded-3xl bg-bone/65 px-7 sm:px-12 py-10 sm:py-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#965A2B] font-semibold">
              {locale === 'fr'
                ? 'Souliers façonnés à la main en Côte d’Ivoire'
                : "Handcrafted footwear from Côte d'Ivoire"}
            </p>
            <h1 className="font-display text-[38px] sm:text-[52px] leading-[1.06] text-[#38251A]">
              {headingByGender[genderFilter][locale]}
            </h1>
            <p className="text-[15px] text-[#63554A] leading-relaxed max-w-xl">
              {locale === 'fr'
                ? 'Mocassins, richelieus et ballerines en cuir pleine fleur véritable, cousus à la main par nos maîtres artisans.'
                : 'Loafers, Oxfords, and ballerinas crafted in genuine full-grain leather and hand-stitched by our master artisans.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[13px] text-[#63554A] lg:pb-1 shrink-0">
            <div>
              <p className="font-display text-[34px] leading-none text-[#38251A] tabular-nums">
                {filtered.length}
              </p>
              <p className="text-[12px] text-[#63554A] mt-1">
                {locale === 'fr'
                  ? filtered.length > 1
                    ? 'modèles disponibles'
                    : 'modèle disponible'
                  : filtered.length > 1
                  ? 'available models'
                  : 'available model'}
              </p>
            </div>
            <span className="hidden sm:block w-px h-10 bg-[#38251A]/12" aria-hidden="true" />
            <div className="space-y-1 text-[12.5px] leading-snug">
              <p className="font-medium text-[#38251A]">
                {locale === 'fr' ? 'Cuir pleine fleur' : 'Full-grain leather'}
              </p>
              <p className="text-[#63554A]">
                {locale === 'fr' ? 'Livraison internationale · 3 sem. max' : 'Worldwide shipping · 3 wks max'}
              </p>
            </div>
          </div>
        </header>
      </Reveal>

      {/* Modern Rounded Filters Toolbar */}
      <Reveal variant="fade-up" delay={1}>
        <div className="bg-cream-soft rounded-3xl p-4 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Gender segmented filter pills */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', locale === 'fr' ? 'Tout' : 'All'],
                  ['homme', locale === 'fr' ? 'Homme' : 'Men'],
                  ['femme', locale === 'fr' ? 'Femme' : 'Women'],
                  ['unisex', locale === 'fr' ? 'Mixte' : 'Unisex'],
                ] as [GenderFilter, string][]
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onGenderFilterChange(val)}
                  className={`px-4 py-2 rounded-full text-[13px] font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                    genderFilter === val
                      ? 'bg-[#38251A] text-[#FAF6EE]'
                      : 'bg-[#FAF6EE] text-[#63554A] hover:bg-[#EFE8DC] hover:text-[#38251A]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Search & Sort controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1 sm:flex-initial">
                <Search
                  className="w-4 h-4 text-[#63554A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.6}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={locale === 'fr' ? 'Rechercher un modèle…' : 'Search a model…'}
                  className="pl-10 pr-9 py-2.5 rounded-full text-[13px] bg-[#FAF6EE] border border-transparent text-[#38251A] placeholder:text-[#8E7F72] focus:outline-none focus:border-[#965A2B]/40 w-full sm:w-64 transition-colors"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={locale === 'fr' ? 'Effacer' : 'Clear'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#63554A] hover:text-[#38251A] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="inline-flex items-center gap-2 rounded-full bg-[#FAF6EE] px-4 py-2.5 text-[13px]">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#965A2B] shrink-0" strokeWidth={1.7} />
                <select
                  aria-label={locale === 'fr' ? 'Trier par' : 'Sort by'}
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="bg-transparent text-[#38251A] font-medium focus:outline-none cursor-pointer pr-1"
                >
                  <option value="featured">{locale === 'fr' ? 'En vedette' : 'Featured'}</option>
                  <option value="price-asc">{locale === 'fr' ? 'Prix croissant' : 'Price: Low to High'}</option>
                  <option value="price-desc">{locale === 'fr' ? 'Prix décroissant' : 'Price: High to Low'}</option>
                  <option value="name-asc">{locale === 'fr' ? 'Nom (A–Z)' : 'Name (A–Z)'}</option>
                </select>
              </div>
            </div>
          </div>

          <div className="h-px w-full bg-[#38251A]/8" />

          {/* Category pills matching homepage */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                  categoryFilter === 'all'
                    ? 'bg-[#965A2B] text-[#FAF6EE]'
                    : 'bg-[#EFE8DC] text-[#38251A] hover:bg-[#E4D9C7]'
                }`}
              >
                {locale === 'fr' ? 'Toutes catégories' : 'All categories'}
              </button>
              {availableCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-[#965A2B] text-[#FAF6EE]'
                      : 'bg-[#EFE8DC] text-[#38251A] hover:bg-[#E4D9C7]'
                  }`}
                >
                  {CATEGORY_LABELS[cat][locale]}
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#965A2B] hover:text-[#38251A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>{locale === 'fr' ? 'Réinitialiser' : 'Reset'}</span>
              </button>
            )}
          </div>
        </div>
      </Reveal>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-cream-soft p-14 text-center space-y-4">
          <p className="font-display text-[28px] text-[#38251A]">
            {locale === 'fr' ? 'Aucun modèle trouvé' : 'No models found'}
          </p>
          <p className="text-[14.5px] text-[#63554A] max-w-md mx-auto">
            {locale === 'fr'
              ? 'Essayez de modifier vos filtres ou votre recherche pour découvrir l’ensemble de la collection.'
              : 'Try adjusting your filters or search query to explore the full collection.'}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium cursor-pointer hover:bg-[#965A2B] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{locale === 'fr' ? 'Réinitialiser les filtres' : 'Reset filters'}</span>
          </button>
        </div>
      ) : (
        <div
          key={`${genderFilter}-${categoryFilter}-${sortMode}-${query}`}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 pt-2"
        >
          {filtered.map((product, index) => (
            <Reveal
              key={product.id}
              variant="fade-up"
              delay={index % 3}
              className="animate-filter-card"
            >
              <ProductCard
                product={product}
                locale={locale}
                currency={currency}
                fxRates={fxRates}
                isFavorite={favorites.includes(product.id)}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectProduct}
                onQuickAdd={onQuickAdd}
              />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}
