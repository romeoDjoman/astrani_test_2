import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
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

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10 py-14 space-y-10 animate-page-reveal">
      <header className="space-y-4 max-w-2xl">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#965A2B] font-semibold">
          {locale === 'fr' ? 'Souliers façonnés à la main en Côte d’Ivoire' : "Handcrafted footwear from Côte d'Ivoire"}
        </p>
        <h1 className="font-display text-[38px] sm:text-[50px] leading-[1.06] text-[#38251A]">
          {headingByGender[genderFilter][locale]}
        </h1>
        <p className="text-[15px] text-[#63554A] leading-relaxed">
          {locale === 'fr'
            ? 'Mocassins, richelieus et ballerines en cuir pleine fleur véritable, cousus à la main par nos maîtres artisans.'
            : 'Loafers, Oxfords, and ballerinas crafted in genuine full-grain leather and hand-stitched by our master artisans.'}
        </p>
      </header>

      {/* Filters bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-y border-[#38251A]/10 py-5">
        {/* Gender tabs */}
        <div className="flex flex-wrap gap-2">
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
              className={`px-4 py-2 text-[12px] uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer border ${
                genderFilter === val
                  ? 'bg-[#38251A] text-[#FAF6EE] border-[#38251A]'
                  : 'bg-white text-[#38251A] border-[#38251A]/15 hover:border-[#965A2B]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Search & sort */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#63554A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={locale === 'fr' ? 'Rechercher un modèle…' : 'Search a model…'}
              className="pl-9 pr-8 py-2 text-[13px] bg-white border border-[#38251A]/15 text-[#38251A] placeholder:text-[#8E7F72] focus:outline-none focus:border-[#965A2B] w-full sm:w-56"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={locale === 'fr' ? 'Effacer' : 'Clear'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#63554A] hover:text-[#38251A] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-2 border border-[#38251A]/15 bg-white px-3 py-2 text-[12.5px]">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#965A2B] shrink-0" />
            <select
              aria-label={locale === 'fr' ? 'Trier par' : 'Sort by'}
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="bg-transparent text-[#38251A] font-medium focus:outline-none cursor-pointer"
            >
              <option value="featured">{locale === 'fr' ? 'En vedette' : 'Featured'}</option>
              <option value="price-asc">{locale === 'fr' ? 'Prix croissant' : 'Price: Low to High'}</option>
              <option value="price-desc">{locale === 'fr' ? 'Prix décroissant' : 'Price: High to Low'}</option>
              <option value="name-asc">{locale === 'fr' ? 'Nom (A–Z)' : 'Name (A–Z)'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category chips */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-colors cursor-pointer ${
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
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#965A2B] text-[#FAF6EE]'
                  : 'bg-[#EFE8DC] text-[#38251A] hover:bg-[#E4D9C7]'
              }`}
            >
              {CATEGORY_LABELS[cat][locale]}
            </button>
          ))}
        </div>
        <p className="text-[12.5px] text-[#63554A]">
          {filtered.length}{' '}
          {locale === 'fr'
            ? filtered.length > 1
              ? 'modèles'
              : 'modèle'
            : filtered.length > 1
            ? 'models'
            : 'model'}
        </p>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-transparent bg-cream-soft p-14 text-center space-y-4">
          <p className="font-display text-[26px] text-[#38251A]">
            {locale === 'fr' ? 'Aucun modèle trouvé' : 'No models found'}
          </p>
          <p className="text-[14px] text-[#63554A]">
            {locale === 'fr'
              ? 'Essayez de modifier vos filtres ou votre recherche.'
              : 'Try adjusting your filters or search query.'}
          </p>
          <button
            type="button"
            onClick={() => {
              onGenderFilterChange('all');
              setCategoryFilter('all');
              setQuery('');
            }}
            className="px-6 py-2.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] cursor-pointer hover:bg-[#965A2B] transition-colors"
          >
            {locale === 'fr' ? 'Réinitialiser les filtres' : 'Reset filters'}
          </button>
        </div>
      ) : (
        <div
          key={`${genderFilter}-${categoryFilter}-${sortMode}-${query}`}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8"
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
