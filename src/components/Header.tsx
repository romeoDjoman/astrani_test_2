import { ShoppingBag, Search, User, Menu, X, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Currency, GenderFilter, Locale, RouteView } from '../types/astrani';
import { useAuth } from '../context/AuthContext';
import { useScrollMetrics } from '../hooks/useMotion';
import { BRAND_LOGO_OFFICIAL } from '../data/defaults';

interface HeaderProps {
  activeRoute: RouteView;
  onNavigate: (route: RouteView) => void;
  onSelectCollectionGender: (gender: GenderFilter) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenSearch: () => void;
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
  flashPromoActive?: boolean;
  flashPromoText?: string;
}

export function Header({
  activeRoute,
  onNavigate,
  onSelectCollectionGender,
  cartCount,
  onOpenCart,
  onOpenSearch,
  locale,
  onLocaleChange,
  currency,
  onCurrencyChange,
  flashPromoActive,
  flashPromoText,
}: HeaderProps) {
  const { user, isAdmin, signOut } = useAuth();
  const [bannerOpen, setBannerOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const { scrollY, progress } = useScrollMetrics();
  const isScrolled = scrollY > 18;

  const goCollection = (gender: GenderFilter) => {
    onSelectCollectionGender(gender);
    setCollectionOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <div
      className={`sticky top-0 z-40 backdrop-blur-md transition-[background-color,box-shadow,border-color] duration-300 no-print ${
        isScrolled
          ? 'bg-cream/96 border-b border-espresso/12 shadow-[0_10px_30px_-22px_rgba(56,37,26,0.38)]'
          : 'bg-cream/88 border-b border-espresso/8'
      }`}
    >
      {/* Top announcement bar */}
      {bannerOpen && (
        <div className="hidden sm:flex items-center justify-between px-6 lg:px-10 h-9 bg-espresso text-cream text-[12px]">
          <p className="truncate tracking-[0.02em] text-left">
            {locale === 'fr'
              ? 'Fabrication & livraison en 3 semaines maximum · Paiement sécurisé 100 %'
              : 'Production and delivery within 3 weeks maximum · 100% secure payment'}
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide">
              <button
                type="button"
                onClick={() => onLocaleChange('fr')}
                className={`px-1.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                  locale === 'fr' ? 'text-espresso bg-cream' : 'text-bone/80 hover:text-cream'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => onLocaleChange('en')}
                className={`px-1.5 py-0.5 rounded-full transition-colors cursor-pointer ${
                  locale === 'en' ? 'text-espresso bg-cream' : 'text-bone/80 hover:text-cream'
                }`}
              >
                EN
              </button>
            </div>
            <span className="text-cream/25" aria-hidden="true">|</span>
            <select
              aria-label={locale === 'fr' ? 'Choisir la devise' : 'Select currency'}
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value as Currency)}
              className="bg-transparent text-[11px] text-cream font-medium cursor-pointer focus:outline-none pr-1"
            >
              <option value="EUR" className="text-espresso">EUR (€)</option>
              <option value="XOF" className="text-espresso">FCFA (XOF)</option>
              <option value="USD" className="text-espresso">USD ($)</option>
              <option value="GBP" className="text-espresso">GBP (£)</option>
            </select>
            <button
              type="button"
              onClick={() => setBannerOpen(false)}
              aria-label={locale === 'fr' ? 'Fermer le bandeau' : 'Dismiss banner'}
              className="text-bone/80 hover:text-cream transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main navigation bar (original bar style + exact astrani_ecommerce menu items) */}
      <header className="max-w-[1440px] mx-auto flex items-center justify-between gap-2 sm:gap-4 lg:gap-8 px-3.5 sm:px-6 lg:px-10 h-16 overflow-x-clip">
        {/* Zone 1: Brand logo */}
        <button
          type="button"
          onClick={() => {
            onNavigate('boutique');
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 cursor-pointer group min-w-0"
          aria-label="ASTRANI Accueil"
        >
          <img
            src={BRAND_LOGO_OFFICIAL}
            alt=""
            className="h-8 sm:h-11 md:h-12 w-auto object-contain mix-blend-multiply transition-opacity group-hover:opacity-80 shrink-0"
          />
          <span
            translate="no"
            className="notranslate font-display text-[19px] sm:text-2xl md:text-3xl font-medium tracking-[0.14em] sm:tracking-[0.2em] text-espresso uppercase leading-none transition-opacity group-hover:opacity-80 whitespace-nowrap"
          >
            ASTRANI
          </span>
        </button>

        {/* Zone 2: Exact 4 menu items from astrani_ecommerce/site-nav.tsx */}
        <nav
          className="hidden lg:flex items-center gap-8 text-[13px] font-medium tracking-[0.08em] uppercase text-stone"
          aria-label={locale === 'fr' ? 'Navigation principale' : 'Main navigation'}
        >
          <button
            type="button"
            onClick={() => onNavigate('boutique')}
            data-active={activeRoute === 'boutique'}
            className={`editorial-link py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeRoute === 'boutique' ? 'text-espresso' : 'text-stone hover:text-cognac'
            }`}
          >
            {locale === 'fr' ? 'Accueil' : 'Home'}
          </button>

          {/* COLLECTION with exact dropdown: Homme / Femme / Mixte / Promotion */}
          <div
            className="relative"
            onMouseEnter={() => setCollectionOpen(true)}
            onMouseLeave={() => setCollectionOpen(false)}
          >
            <button
              type="button"
              onClick={() => goCollection('all')}
              data-active={activeRoute === 'collection'}
              className={`editorial-link py-1 whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                activeRoute === 'collection'
                  ? 'text-espresso'
                  : 'text-stone hover:text-cognac'
              }`}
            >
              <span>{locale === 'fr' ? 'Collection' : 'Collection'}</span>
              <ChevronDown
                strokeWidth={1.6}
                className={`w-3.5 h-3.5 transition-transform duration-300 ${
                  collectionOpen ? 'rotate-180 text-cognac' : ''
                }`}
              />
            </button>

            <div
              className={`absolute top-full left-1/2 -translate-x-1/2 pt-3 w-52 z-50 transition-all duration-200 ${
                collectionOpen
                  ? 'opacity-100 visible translate-y-0'
                  : 'opacity-0 invisible -translate-y-1.5 pointer-events-none'
              }`}
            >
              <div className="bg-cream rounded-2xl border border-espresso/12 shadow-2xl py-2.5 flex flex-col text-center text-[11.5px] tracking-[0.16em] uppercase overflow-hidden">
                <button
                  type="button"
                  onClick={() => goCollection('homme')}
                  className="py-2.5 px-4 text-espresso hover:bg-bone hover:text-cognac transition-colors cursor-pointer"
                >
                  {locale === 'fr' ? 'Homme' : 'Men'}
                </button>
                <button
                  type="button"
                  onClick={() => goCollection('femme')}
                  className="py-2.5 px-4 text-espresso hover:bg-bone hover:text-cognac transition-colors cursor-pointer"
                >
                  {locale === 'fr' ? 'Femme' : 'Women'}
                </button>
                <button
                  type="button"
                  onClick={() => goCollection('unisex')}
                  className="py-2.5 px-4 text-espresso hover:bg-bone hover:text-cognac transition-colors cursor-pointer"
                >
                  {locale === 'fr' ? 'Mixte' : 'Unisex'}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('maison')}
            data-active={activeRoute === 'maison'}
            className={`editorial-link py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeRoute === 'maison' ? 'text-espresso' : 'text-stone hover:text-cognac'
            }`}
          >
            {locale === 'fr' ? 'La Marque' : 'The Brand'}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('conseil')}
            data-active={activeRoute === 'conseil'}
            className={`editorial-link py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeRoute === 'conseil' ? 'text-espresso' : 'text-stone hover:text-cognac'
            }`}
          >
            {locale === 'fr' ? 'Contact' : 'Contact'}
          </button>
        </nav>

        {/* Zone 3: Search, Account & Bag (compact on mobile, pill on sm+) */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={locale === 'fr' ? 'Rechercher' : 'Search'}
            className="w-9 h-9 rounded-full flex items-center justify-center text-espresso hover:bg-bone transition-colors cursor-pointer shrink-0"
          >
            <Search className="w-4 h-4" strokeWidth={1.7} />
          </button>

          <div
            className="relative"
            onMouseEnter={() => user && setAccountOpen(true)}
            onMouseLeave={() => setAccountOpen(false)}
          >
            <button
              type="button"
              onClick={() => onNavigate('compte')}
              aria-label={locale === 'fr' ? 'Mon compte' : 'Account'}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                activeRoute === 'compte' || activeRoute === 'gestion'
                  ? 'bg-espresso text-cream'
                  : 'text-espresso hover:bg-bone'
              }`}
              title={user?.displayName || (locale === 'fr' ? 'Mon compte' : 'Account')}
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover ring-1 ring-cognac/40"
                />
              ) : (
                <User className="w-4 h-4" strokeWidth={1.7} />
              )}
            </button>

            {user && (
              <div
                className={`absolute top-full right-0 pt-2 w-48 z-50 transition-all duration-200 ${
                  accountOpen
                    ? 'opacity-100 visible translate-y-0'
                    : 'opacity-0 invisible -translate-y-1.5 pointer-events-none'
                }`}
              >
                <div className="bg-cream border border-espresso/12 shadow-2xl py-3 flex flex-col text-center text-[11px] uppercase tracking-[0.14em]">
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('compte');
                      setAccountOpen(false);
                    }}
                    className="py-2.5 px-4 text-espresso hover:bg-bone hover:text-cognac transition-colors cursor-pointer"
                  >
                    {locale === 'fr' ? 'Mon compte' : 'My account'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('livraison');
                      setAccountOpen(false);
                    }}
                    className="py-2.5 px-4 text-espresso hover:bg-bone hover:text-cognac transition-colors cursor-pointer"
                  >
                    {locale === 'fr' ? 'Mes commandes' : 'My orders'}
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('gestion');
                        setAccountOpen(false);
                      }}
                      className="py-2.5 px-4 text-cognac font-semibold hover:bg-bone transition-colors cursor-pointer"
                    >
                      Back-Office
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      signOut();
                      setAccountOpen(false);
                    }}
                    className="py-2.5 px-4 text-espresso hover:bg-bone hover:text-cognac transition-colors cursor-pointer"
                  >
                    {locale === 'fr' ? 'Déconnexion' : 'Sign out'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={
              locale === 'fr'
                ? `Panier${cartCount > 0 ? ` (${cartCount})` : ''}`
                : `Bag${cartCount > 0 ? ` (${cartCount})` : ''}`
            }
            className="relative flex items-center justify-center gap-2 w-9 h-9 sm:w-auto sm:h-auto sm:px-4 sm:py-2 rounded-full text-[12.5px] font-medium tracking-[0.02em] text-cream bg-espresso hover:bg-cognac active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <ShoppingBag className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" strokeWidth={1.7} />
            <span className="hidden sm:inline">
              {locale === 'fr' ? 'Panier' : 'Bag'}
              {cartCount > 0 ? ` (${cartCount})` : ''}
            </span>
            {cartCount > 0 && (
              <span className="sm:hidden absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-mustard text-espresso text-[10px] font-bold flex items-center justify-center tabular-nums leading-none">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-full text-espresso hover:bg-bone cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile navigation drawer matching exact astrani_ecommerce menu items */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-espresso/8 bg-cream-soft px-5 py-4 space-y-3 animate-page-reveal">
          <nav className="flex flex-col divide-y divide-espresso/6">
            <button
              type="button"
              onClick={() => {
                onNavigate('boutique');
                setMobileMenuOpen(false);
              }}
              className={`py-3 text-left text-[15px] font-medium cursor-pointer ${
                activeRoute === 'boutique' ? 'text-cognac' : 'text-espresso'
              }`}
            >
              {locale === 'fr' ? 'Accueil' : 'Home'}
            </button>

            <div className="py-3 space-y-2.5">
              <button
                type="button"
                onClick={() => goCollection('all')}
                className={`text-left text-[15px] font-medium cursor-pointer block ${
                  activeRoute === 'collection' ? 'text-cognac' : 'text-espresso'
                }`}
              >
                {locale === 'fr' ? 'Collection' : 'Collection'}
              </button>
              <div className="flex flex-wrap gap-2 pl-2">
                <button
                  type="button"
                  onClick={() => goCollection('homme')}
                  className="px-3 py-1 rounded-full bg-bone text-espresso text-[12px] font-medium cursor-pointer"
                >
                  {locale === 'fr' ? 'Homme' : 'Men'}
                </button>
                <button
                  type="button"
                  onClick={() => goCollection('femme')}
                  className="px-3 py-1 rounded-full bg-bone text-espresso text-[12px] font-medium cursor-pointer"
                >
                  {locale === 'fr' ? 'Femme' : 'Women'}
                </button>
                <button
                  type="button"
                  onClick={() => goCollection('unisex')}
                  className="px-3 py-1 rounded-full bg-bone text-espresso text-[12px] font-medium cursor-pointer"
                >
                  {locale === 'fr' ? 'Mixte' : 'Unisex'}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onNavigate('maison');
                setMobileMenuOpen(false);
              }}
              className={`py-3 text-left text-[15px] font-medium cursor-pointer ${
                activeRoute === 'maison' ? 'text-cognac' : 'text-espresso'
              }`}
            >
              {locale === 'fr' ? 'La Marque' : 'The Brand'}
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigate('conseil');
                setMobileMenuOpen(false);
              }}
              className={`py-3 text-left text-[15px] font-medium cursor-pointer ${
                activeRoute === 'conseil' ? 'text-cognac' : 'text-espresso'
              }`}
            >
              {locale === 'fr' ? 'Contact' : 'Contact'}
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigate('compte');
                setMobileMenuOpen(false);
              }}
              className="py-3 text-left text-[15px] font-medium text-espresso cursor-pointer"
            >
              {locale === 'fr' ? 'Mon compte & favoris' : 'Account & wishlist'}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onNavigate('gestion');
                  setMobileMenuOpen(false);
                }}
                className="py-3 text-left text-[15px] font-medium text-cognac cursor-pointer"
              >
                Back-Office
              </button>
            )}
          </nav>

          <div className="pt-3 border-t border-espresso/8 flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onLocaleChange('fr')}
                className={`px-2.5 py-1 rounded-full cursor-pointer ${locale === 'fr' ? 'bg-espresso text-cream' : 'text-stone'}`}
              >
                Français
              </button>
              <button
                type="button"
                onClick={() => onLocaleChange('en')}
                className={`px-2.5 py-1 rounded-full cursor-pointer ${locale === 'en' ? 'bg-espresso text-cream' : 'text-stone'}`}
              >
                English
              </button>
            </div>
            <select
              aria-label={locale === 'fr' ? 'Choisir la devise' : 'Select currency'}
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value as Currency)}
              className="rounded-xl border border-espresso/15 bg-white px-3 py-1.5 text-[12px] font-medium"
            >
              <option value="EUR">EUR (€)</option>
              <option value="XOF">FCFA (XOF)</option>
              <option value="USD">USD ($)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </div>
      )}

      {/* Subtle scroll reading progress hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-transparent overflow-hidden"
      >
        <div
          className="h-full w-full bg-gradient-to-r from-cognac via-mustard to-cognac origin-left will-change-transform"
          style={{ transform: `scaleX(${progress.toFixed(4)})` }}
        />
      </div>
    </div>
  );
}
