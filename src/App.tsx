import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, ShieldCheck, X } from 'lucide-react';
import {
  CartItem,
  CmsPage,
  Currency,
  GDPRPreferences,
  GenderFilter,
  Locale,
  OrderRecord,
  Product,
  ProductCategory,
  PromotionCampaign,
  RouteView,
  SiteSettings,
} from './types/astrani';
import {
  BRAND_CRAFT_IMAGE,
  BRAND_HERO_SAVOIR_FAIRE,
  BRAND_MOC_COGNAC,
  DEFAULT_SITE_SETTINGS,
  ENRICHED_INITIAL_PRODUCTS,
  INITIAL_CMS_PAGES,
  INITIAL_PROMOTIONS,
} from './data/defaults';
import { useScrollMetrics } from './hooks/useMotion';
import { ParallaxFrame, Reveal } from './components/Reveal';
import {
  fetchOrdersForUser,
  fetchProductsFromDb,
  fetchPromotionsFromDb,
  fetchPublishedPagesFromDb,
  fetchSiteSettingsFromDb,
} from './lib/firestoreService';
import { useAuth } from './context/AuthContext';
import { CATEGORY_LABELS, buildWhatsAppUrl } from './utils/format';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { SearchModal } from './components/SearchModal';
import { InvoiceModal } from './components/InvoiceModal';
import { GDPRModal } from './components/GDPRModal';
import { BrandView } from './components/BrandView';
import { ShippingView } from './components/ShippingView';
import { ConciergeView } from './components/ConciergeView';
import { AccountView } from './components/AccountView';
import { PromotionsView } from './components/PromotionsView';
import { CmsPageView } from './components/CmsPageView';
import { BackOfficeView } from './components/BackOfficeView';
import { CollectionView } from './components/CollectionView';

const STORAGE_CART = 'astrani_cart_v2';
const STORAGE_PREFS = 'astrani_prefs_v2';
const STORAGE_GDPR = 'astrani_gdpr_v2';

export function App() {
  const { user, isAdmin, favorites, toggleFavorite, authError, clearAuthError } = useAuth();
  const { scrollY } = useScrollMetrics();

  const [route, setRoute] = useState<RouteView>('boutique');
  const [activePageSlug, setActivePageSlug] = useState<string>('mentions-legales');

  const [locale, setLocale] = useState<Locale>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_PREFS) || '{}');
      return saved.locale === 'en' ? 'en' : 'fr';
    } catch {
      return 'fr';
    }
  });
  const [currency, setCurrency] = useState<Currency>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_PREFS) || '{}');
      if (['EUR', 'XOF', 'USD', 'GBP'].includes(saved.currency)) return saved.currency;
    } catch {}
    return 'EUR';
  });

  const [products, setProducts] = useState<Product[]>(ENRICHED_INITIAL_PRODUCTS);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [promotions, setPromotions] = useState<PromotionCampaign[]>(INITIAL_PROMOTIONS);
  const [pages, setPages] = useState<CmsPage[]>(INITIAL_CMS_PAGES);
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  const [genderFilter, setGenderFilter] = useState<GenderFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [slideIdx, setSlideIdx] = useState(0);
  const [heroSwitched, setHeroSwitched] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_CART) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);

  const [gdprPrefs, setGdprPrefs] = useState<GDPRPreferences>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_GDPR) || 'null');
      if (saved && saved.essential) return saved;
    } catch {}
    return { essential: true, analytics: false, marketing: false };
  });
  const [gdprOpen, setGdprOpen] = useState(false);
  const [paymentBanner, setPaymentBanner] = useState<{
    kind: 'success' | 'pending' | 'cancelled' | 'error';
    message: string;
  } | null>(null);

  const refreshStorefrontFromDb = async () => {
    const [dbProducts, dbSettings, dbPromos, dbPages] = await Promise.allSettled([
      fetchProductsFromDb(),
      fetchSiteSettingsFromDb(),
      fetchPromotionsFromDb(),
      fetchPublishedPagesFromDb(),
    ]);
    if (dbProducts.status === 'fulfilled' && dbProducts.value.length > 0) {
      const hasAstraniEcoCatalog = dbProducts.value.some((p) => p.id.startsWith('ast-'));
      if (hasAstraniEcoCatalog) {
        setProducts(dbProducts.value);
      }
    }
    if (dbSettings.status === 'fulfilled' && dbSettings.value) {
      const remoteSettings = dbSettings.value;
      const sanitizedPartners = (remoteSettings.partners || []).map((partner) =>
        /j[eè]ko/i.test(partner.name)
          ? {
              ...partner,
              name: 'CinetPay & Stripe',
              role: {
                fr: 'Paiement mobile (Wave, Orange, MTN, Moov) & paiements internationaux',
                en: 'Mobile Money (Wave, Orange, MTN, Moov) & international payments',
              },
              location: 'Abidjan · Paris',
            }
          : partner
      );
      setSettings((prev) => ({
        ...prev,
        ...remoteSettings,
        partners: sanitizedPartners.length > 0 ? sanitizedPartners : prev.partners,
        heroSlides:
          remoteSettings.heroSlides &&
          remoteSettings.heroSlides.some((s) => s.image.includes('hero-134A'))
            ? remoteSettings.heroSlides
            : prev.heroSlides,
        flashPromo: remoteSettings.flashPromo || prev.flashPromo,
      }));
    }
    if (dbPromos.status === 'fulfilled' && dbPromos.value.length > 0) {
      setPromotions(dbPromos.value);
    }
    if (dbPages.status === 'fulfilled' && dbPages.value.length > 0) {
      const bySlug = new Map<string, CmsPage>();
      for (const p of INITIAL_CMS_PAGES) bySlug.set(p.slug, p);
      for (const p of dbPages.value) bySlug.set(p.slug, p);
      setPages(Array.from(bySlug.values()));
    }
  };

  useEffect(() => {
    refreshStorefrontFromDb();

    const params = new URLSearchParams(window.location.search);
    const paymentState = params.get('payment');
    const provider = params.get('provider');
    const ref = params.get('ref');
    const sessionId = params.get('session_id');
    const txId = params.get('tx');

    if (!paymentState) return;
    window.history.replaceState({}, '', window.location.pathname);

    if (paymentState === 'cancelled') {
      setPaymentBanner({
        kind: 'cancelled',
        message:
          locale === 'fr'
            ? `Paiement annulé${ref ? ` (${ref})` : ''}. Votre commande reste disponible dans votre espace client.`
            : `Payment cancelled${ref ? ` (${ref})` : ''}. Your order remains in your account.`,
      });
      return;
    }

    if (paymentState === 'success' && provider === 'stripe' && sessionId) {
      fetch(`/api/payments/stripe/verify-session?session_id=${encodeURIComponent(sessionId)}`)
        .then((r) => r.json())
        .then((data) => {
          setPaymentBanner(
            data.paid
              ? {
                  kind: 'success',
                  message:
                    locale === 'fr'
                      ? `Paiement Stripe confirmé${data.orderRef ? ` (${data.orderRef})` : ''}. Merci pour votre confiance.`
                      : `Stripe payment confirmed${data.orderRef ? ` (${data.orderRef})` : ''}. Thank you.`,
                }
              : {
                  kind: 'pending',
                  message:
                    locale === 'fr'
                      ? `Paiement Stripe en cours de confirmation${ref ? ` (${ref})` : ''}.`
                      : `Stripe payment awaiting confirmation${ref ? ` (${ref})` : ''}.`,
                }
          );
        })
        .catch(() =>
          setPaymentBanner({
            kind: 'error',
            message:
              locale === 'fr'
                ? 'Vérification Stripe momentanément indisponible.'
                : 'Stripe verification temporarily unavailable.',
          })
        );
    } else if (paymentState === 'success' && provider === 'cinetpay' && txId) {
      fetch('/api/payments/cinetpay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId: txId }),
      })
        .then((r) => r.json())
        .then((data) => {
          setPaymentBanner(
            data.paid
              ? {
                  kind: 'success',
                  message:
                    locale === 'fr'
                      ? `Paiement mobile CinetPay confirmé${ref ? ` (${ref})` : ''}. Merci pour votre confiance.`
                      : `CinetPay mobile payment confirmed${ref ? ` (${ref})` : ''}. Thank you.`,
                }
              : {
                  kind: 'pending',
                  message:
                    locale === 'fr'
                      ? `Paiement mobile CinetPay en cours de validation${ref ? ` (${ref})` : ''}.`
                      : `CinetPay mobile payment awaiting validation${ref ? ` (${ref})` : ''}.`,
                }
          );
        })
        .catch(() =>
          setPaymentBanner({
            kind: 'error',
            message:
              locale === 'fr'
                ? 'Vérification CinetPay momentanément indisponible.'
                : 'CinetPay verification temporarily unavailable.',
          })
        );
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      return;
    }
    fetchOrdersForUser(user.uid)
      .then((list) => setOrders(list))
      .catch(() => setOrders([]));
  }, [user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_PREFS, JSON.stringify({ locale, currency }));
  }, [locale, currency]);

  useEffect(() => {
    localStorage.setItem(STORAGE_GDPR, JSON.stringify(gdprPrefs));
  }, [gdprPrefs]);

  useEffect(() => {
    if (settings.heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroSwitched(true);
      setSlideIdx((prev) => (prev + 1) % settings.heroSlides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [settings.heroSlides.length]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (genderFilter !== 'all' && p.gender !== genderFilter && p.gender !== 'unisex') {
        return false;
      }
      if (categoryFilter !== 'all' && p.category !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [products, genderFilter, categoryFilter]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleAddToCart = (product: Product, colorwayId: string, size: string) => {
    const cw = colorwayId || product.colorways[0]?.id || 'default';
    const sz = size || product.sizes[0] || 'Unique';
    const key = `${product.id}__${cw}__${sz}`;
    setCart((prev) => {
      const existing = prev.find((it) => it.key === key);
      if (existing) {
        return prev.map((it) => (it.key === key ? { ...it, quantity: it.quantity + 1 } : it));
      }
      return [...prev, { key, productId: product.id, colorwayId: cw, size: sz, quantity: 1 }];
    });
    setCartOpen(true);
  };

  const handleQuickAdd = (product: Product) => {
    const cw = product.colorways[0]?.id || 'default';
    const sz = product.sizes[Math.floor(product.sizes.length / 2)] || product.sizes[0] || 'Unique';
    handleAddToCart(product, cw, sz);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) => (it.key === key ? { ...it, quantity: it.quantity + delta } : it))
        .filter((it) => it.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((it) => it.key !== key));
  };

  const handleNavigate = (next: RouteView) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCollectionGender = (gender: GenderFilter) => {
    setGenderFilter(gender);
    setCategoryFilter('all');
    setRoute('collection');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPage = (slug: string) => {
    setActivePageSlug(slug);
    setRoute('page');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentSlide = settings.heroSlides[slideIdx] || settings.heroSlides[0];
  const activeCmsPage = pages.find((p) => p.slug === activePageSlug) || null;
  const heroScale = 1 + Math.min(0.035, scrollY * 0.000045);

  // Maintenance screen for non-admins (except when navigating to Back-Office to sign in)
  if (settings.maintenanceMode && !isAdmin && route !== 'gestion') {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-cream-soft rounded-3xl border border-transparent p-10 text-center space-y-6">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#965A2B] font-semibold">
            Maison Astrani
          </p>
          <h1 className="font-display text-[34px] text-[#38251A] leading-tight">
            {locale === 'fr' ? 'Boutique momentanément en maintenance' : 'Boutique under maintenance'}
          </h1>
          <p className="text-[14.5px] text-[#63554A] leading-relaxed">
            {settings.maintenanceMessage[locale]}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={buildWhatsAppUrl('Bonjour ASTRANI, je souhaite vous contacter.', settings.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13.5px] font-medium hover:bg-[#965A2B]"
            >
              WhatsApp Conciergerie
            </a>
            <button
              type="button"
              onClick={() => handleNavigate('gestion')}
              className="px-6 py-3 rounded-full border border-[#38251A]/15 text-[13.5px] text-[#38251A] hover:bg-[#EFE8DC] cursor-pointer"
            >
              Accès Gestion
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#241913] flex flex-col">
      <Header
        activeRoute={route}
        onNavigate={handleNavigate}
        onSelectCollectionGender={handleSelectCollectionGender}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        locale={locale}
        onLocaleChange={setLocale}
        currency={currency}
        onCurrencyChange={setCurrency}
        flashPromoActive={settings.flashPromo.isActive}
        flashPromoText={settings.flashPromo.title[locale]}
      />

      {paymentBanner && (
        <div
          className={`w-full px-6 py-3 text-[13px] flex items-center justify-between gap-4 ${
            paymentBanner.kind === 'success'
              ? 'bg-emerald-950 text-[#FAF6EE]'
              : paymentBanner.kind === 'error'
              ? 'bg-red-900 text-[#FAF6EE]'
              : 'bg-[#38251A] text-[#FAF6EE]'
          }`}
          role="status"
        >
          <span className="max-w-5xl mx-auto flex-1 text-center">{paymentBanner.message}</span>
          <button
            type="button"
            onClick={() => setPaymentBanner(null)}
            className="p-1 rounded-full hover:bg-white/10 cursor-pointer shrink-0"
            aria-label={locale === 'fr' ? 'Fermer' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <main className="flex-1">
        {route === 'boutique' && (
          <div>
            {/* Full-Bleed Immersive Editorial Hero — rich espresso canvas, edge-to-edge photography, zero upward text motion */}
            {currentSlide && (
              <section className="w-full bg-espresso text-cream overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch lg:min-h-[580px] lg:h-[calc(100svh-108px)] lg:max-h-[730px]">
                  {/* Photo Stage — full-bleed on top (mobile) and right (desktop) */}
                  <div className="order-1 lg:order-2 lg:col-span-7 grid grid-cols-12 gap-0.5 bg-espresso h-full">
                    {/* Main Active Hero Visual — ZERO text or buttons over the shoes */}
                    <div className="col-span-12 xl:col-span-9 relative overflow-hidden bg-espresso aspect-[4/4] sm:aspect-[16/11] lg:aspect-auto lg:h-full">
                      <div
                        className="absolute inset-0 will-change-transform origin-bottom"
                        style={{
                          transform: `scale(${heroScale.toFixed(4)})`,
                        }}
                      >
                        {settings.heroSlides.map((slide, idx) => {
                          const active = idx === slideIdx;
                          const isSquareMoccasin = slide.image.includes('134A0557');
                          const objPosClass = isSquareMoccasin
                            ? 'object-[50%_88%]'
                            : 'object-[50%_72%]';
                          return (
                            <img
                              key={slide.id}
                              src={slide.image}
                              alt={slide.title[locale]}
                              referrerPolicy="no-referrer"
                              className={`absolute inset-0 w-full h-full object-cover ${objPosClass} transition-opacity duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                                active
                                  ? 'opacity-100'
                                  : 'opacity-0 pointer-events-none'
                              }`}
                            />
                          );
                        })}
                      </div>

                      {/* Subtle seam feather blending the espresso panel into the photography without dimming the shoes */}
                      <div
                        aria-hidden="true"
                        className="hidden lg:block absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-espresso/35 to-transparent pointer-events-none"
                      />
                    </div>

                    {/* Atelier Diptych Column — desktop editorial richness using authentic ASTRANI portrait photography */}
                    <div className="hidden xl:grid xl:col-span-3 grid-rows-2 gap-0.5 bg-espresso h-full">
                      <button
                        type="button"
                        onClick={() => handleSelectCollectionGender('all')}
                        className="group relative overflow-hidden bg-espresso text-left cursor-pointer"
                      >
                        <img
                          src={BRAND_MOC_COGNAC}
                          alt={
                            locale === 'fr'
                              ? 'Mocassin à pampilles cognac Astrani'
                              : 'Astrani cognac tassel loafer'
                          }
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-espresso/80 via-espresso/10 to-transparent" />
                        <span className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-cream font-medium">
                          <span>{locale === 'fr' ? 'Collection' : 'Collection'}</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleNavigate('maison')}
                        className="group relative overflow-hidden bg-espresso text-left cursor-pointer"
                      >
                        <img
                          src={BRAND_CRAFT_IMAGE}
                          alt={
                            locale === 'fr'
                              ? 'Patine artisanale sur bois sculpté Astrani'
                              : 'Astrani hand-burnished craft on carved wood'
                          }
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-espresso/80 via-espresso/10 to-transparent" />
                        <span className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-cream font-medium">
                          <span>{locale === 'fr' ? 'Savoir-faire' : 'Craftsmanship'}</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Espresso Editorial Panel — grounded, warm, high-contrast, zero white void */}
                  <div className="order-2 lg:order-1 lg:col-span-5 relative flex flex-col justify-between px-5 sm:px-8 lg:px-10 xl:px-14 py-8 sm:py-10 lg:py-12 bg-espresso bg-[radial-gradient(ellipse_at_top_left,oklch(0.42_0.09_45/0.38),transparent_65%)]">
                    {/* Top Kicker */}
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-px bg-mustard" aria-hidden="true" />
                        <p className="text-[11px] uppercase tracking-[0.24em] text-mustard font-semibold">
                          {currentSlide.kicker[locale]}
                        </p>
                      </div>
                      {settings.heroSlides.length > 1 && (
                        <span className="font-mono tabular-nums text-[11px] tracking-[0.18em] text-cream/55">
                          {String(slideIdx + 1).padStart(2, '0')} / {String(settings.heroSlides.length).padStart(2, '0')}
                        </span>
                      )}
                    </div>

                    {/* Primary Copy — crisp static on load; pure opacity fade only when user/timer switches slides */}
                    <div
                      key={`${currentSlide.id}-${locale}`}
                      className={`space-y-5 my-auto py-7 lg:py-8 ${
                        heroSwitched ? 'animate-hero-fade' : ''
                      }`}
                    >
                      <h1 className="font-display text-[38px] sm:text-[48px] lg:text-[52px] xl:text-[60px] leading-[1.03] tracking-[-0.015em] text-cream">
                        {currentSlide.title[locale]}
                      </h1>

                      <p className="text-[14.5px] sm:text-[15.5px] text-cream/80 max-w-md leading-[1.68]">
                        {currentSlide.subtitle[locale]}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => handleSelectCollectionGender('all')}
                          className="group/cta inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-cream text-espresso text-[13.5px] font-semibold hover:bg-mustard transition-colors duration-200 cursor-pointer whitespace-nowrap"
                        >
                          <span>{currentSlide.ctaLabel[locale]}</span>
                          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/cta:translate-x-1" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNavigate('promotions')}
                          className="px-6 py-3.5 rounded-full border border-cream/25 text-cream text-[13.5px] font-medium hover:bg-cream/10 transition-colors duration-200 cursor-pointer whitespace-nowrap"
                        >
                          {locale === 'fr' ? 'Offres privilège' : 'Special offers'}
                        </button>
                      </div>
                    </div>

                    {/* Bottom Lookbook Dock — slide thumbnails, arrows, progress, and origin line */}
                    <div className="pt-5 border-t border-cream/15 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        {settings.heroSlides.length > 1 ? (
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2">
                              {settings.heroSlides.map((s, i) => {
                                const isActive = i === slideIdx;
                                const isSquare = s.image.includes('134A0557');
                                return (
                                  <button
                                    key={s.id}
                                    type="button"
                                    aria-label={`Slide ${i + 1}`}
                                    onClick={() => {
                                      setHeroSwitched(true);
                                      setSlideIdx(i);
                                    }}
                                    className={`relative w-14 h-11 rounded-md overflow-hidden cursor-pointer transition-opacity duration-200 ${
                                      isActive
                                        ? 'ring-1 ring-mustard opacity-100'
                                        : 'opacity-50 hover:opacity-85'
                                    }`}
                                  >
                                    <img
                                      src={s.image}
                                      alt={s.title[locale]}
                                      referrerPolicy="no-referrer"
                                      className={`w-full h-full object-cover ${
                                        isSquare ? 'object-[50%_88%]' : 'object-[50%_72%]'
                                      }`}
                                    />
                                    {isActive && (
                                      <span
                                        key={`thumb-bar-${slideIdx}`}
                                        className="block absolute bottom-0 inset-x-0 h-0.5 bg-mustard animate-hero-progress"
                                      />
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-1.5 pl-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setHeroSwitched(true);
                                  setSlideIdx(
                                    (prev) =>
                                      (prev - 1 + settings.heroSlides.length) %
                                      settings.heroSlides.length
                                  );
                                }}
                                aria-label={
                                  locale === 'fr' ? 'Diapositive précédente' : 'Previous slide'
                                }
                                className="w-8 h-8 rounded-full border border-cream/20 text-cream flex items-center justify-center hover:bg-cream hover:text-espresso transition-colors cursor-pointer"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setHeroSwitched(true);
                                  setSlideIdx(
                                    (prev) => (prev + 1) % settings.heroSlides.length
                                  );
                                }}
                                aria-label={
                                  locale === 'fr' ? 'Diapositive suivante' : 'Next slide'
                                }
                                className="w-8 h-8 rounded-full border border-cream/20 text-cream flex items-center justify-center hover:bg-cream hover:text-espresso transition-colors cursor-pointer"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <span />
                        )}

                        <a
                          href="#catalogue"
                          aria-label={
                            locale === 'fr'
                              ? 'Défiler vers la collection'
                              : 'Scroll to collection'
                          }
                          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-cream/65 hover:text-mustard transition-colors whitespace-nowrap"
                        >
                          <span>{locale === 'fr' ? 'Défiler' : 'Scroll'}</span>
                          <ArrowDown className="w-3.5 h-3.5 animate-scroll-cue" />
                        </a>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-cream/55 tracking-[0.04em]">
                        <span>Abidjan · Paris</span>
                        <span aria-hidden="true">/</span>
                        <span>
                          {locale === 'fr'
                            ? 'Cuir pleine fleur'
                            : 'Full-grain leather'}
                        </span>
                        <span aria-hidden="true">/</span>
                        <span>
                          {locale === 'fr'
                            ? 'Façonné à la main'
                            : 'Handcrafted'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Scrolling Marquee */}
            {settings.marqueeItems.length > 0 && (
              <div className="bg-[#EFE8DC] border-y border-[#38251A]/8 py-3 overflow-hidden">
                <div className="flex w-max animate-marquee gap-10 whitespace-nowrap text-[12px] font-medium uppercase tracking-[0.14em] text-[#38251A]">
                  {[...settings.marqueeItems, ...settings.marqueeItems].map((item, i) => (
                    <span key={i} className="inline-flex items-center gap-10">
                      <span>{item[locale]}</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#965A2B]" aria-hidden="true" />
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* FlashPromo Banner matching astrani_ecommerce PromoSettingSeeder.php */}
            {settings.flashPromo.isActive && (
              <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8">
                <Reveal variant="fade-up">
                  <div className="rounded-3xl bg-[#32231A] text-[#FAF6EE] px-7 sm:px-12 py-8 sm:py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div className="space-y-2">
                      <p className="text-[11px] uppercase tracking-[0.24em] text-[#D9B24C] font-semibold">
                        {settings.flashPromo.badge[locale]}
                      </p>
                      <h2 className="font-display text-[28px] sm:text-[36px] leading-tight">
                        {settings.flashPromo.title[locale]}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleNavigate('promotions')}
                      className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#FAF6EE] text-[#38251A] text-[12px] uppercase tracking-[0.18em] font-semibold hover:bg-[#D9B24C] transition-colors cursor-pointer shrink-0"
                    >
                      <span>{settings.flashPromo.ctaLabel[locale]}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </Reveal>
              </section>
            )}

            {/* Catalog Section */}
            <section
              id="catalogue"
              className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10 py-16 space-y-8"
            >
              <Reveal variant="fade-up">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                  <div className="space-y-2">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#965A2B] font-semibold">
                      {locale === 'fr' ? 'Collection Permanente' : 'Permanent Collection'}
                    </p>
                    <h2 className="font-display text-[36px] sm:text-[46px] leading-tight text-[#38251A]">
                      {locale === 'fr' ? 'Souliers & Maroquinerie' : 'Footwear & Leather Goods'}
                    </h2>
                  </div>

                  {/* Gender filter buttons + full collection link */}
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
                        onClick={() => setGenderFilter(val)}
                        className={`px-4 py-2 rounded-full text-[13px] font-medium transition-all duration-300 cursor-pointer ${
                          genderFilter === val
                            ? 'bg-[#38251A] text-[#FAF6EE] shadow-sm'
                            : 'bg-white border border-[#38251A]/10 text-[#63554A] hover:text-[#38251A] hover:border-[#965A2B]/30'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleSelectCollectionGender('all')}
                      className="editorial-link ml-2 text-[13px] font-medium text-[#965A2B] cursor-pointer"
                    >
                      {locale === 'fr' ? 'Voir toute la collection →' : 'View full collection →'}
                    </button>
                  </div>
                </div>
              </Reveal>

              <Reveal variant="line" delay={1}>
                <div className="h-px w-full bg-[#38251A]/12" />
              </Reveal>

              {/* Category filter strip */}
              <Reveal variant="fade-up" delay={1}>
                <div className="flex flex-wrap items-center gap-2 pb-1">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-all duration-300 cursor-pointer ${
                      categoryFilter === 'all'
                        ? 'bg-[#965A2B] text-[#FAF6EE] shadow-sm'
                        : 'bg-[#EFE8DC] text-[#38251A] hover:bg-[#E4D9C7]'
                    }`}
                  >
                    {locale === 'fr' ? 'Toutes catégories' : 'All categories'}
                  </button>
                  {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-all duration-300 cursor-pointer ${
                        categoryFilter === cat
                          ? 'bg-[#965A2B] text-[#FAF6EE] shadow-sm'
                          : 'bg-[#EFE8DC] text-[#38251A] hover:bg-[#E4D9C7]'
                      }`}
                    >
                      {CATEGORY_LABELS[cat][locale]}
                    </button>
                  ))}
                </div>
              </Reveal>

              {/* Product Grid with Staggered Reveals & Filter Transition */}
              <div
                key={`${genderFilter}-${categoryFilter}`}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8"
              >
                {filteredProducts.map((product, index) => (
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
                      fxRates={settings.currencyRates}
                      isFavorite={favorites.includes(product.id)}
                      onToggleFavorite={(id) => toggleFavorite(id)}
                      onSelect={setSelectedProduct}
                      onQuickAdd={handleQuickAdd}
                    />
                  </Reveal>
                ))}
              </div>
            </section>

            {/* Editorial Tradition & Savoir-Faire Section (Scroll Parallax + Curtain Reveals) */}
            <section className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10 py-14">
              <div className="bg-bone/65 rounded-3xl border border-transparent p-7 sm:p-12 lg:p-16 overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                  <div className="lg:col-span-6 space-y-6">
                    <Reveal variant="fade-up">
                      <p className="text-[11px] uppercase tracking-[0.22em] text-[#965A2B] font-semibold">
                        {locale === 'fr'
                          ? 'Tradition & Savoir-Faire · Abidjan × Paris'
                          : 'Heritage & Craft · Abidjan × Paris'}
                      </p>
                      <h2 className="mt-2 font-display text-[36px] sm:text-[46px] leading-[1.06] text-[#38251A]">
                        {locale === 'fr'
                          ? 'Le geste patient derrière chaque silhouette.'
                          : 'The patient craft behind every silhouette.'}
                      </h2>
                    </Reveal>

                    <div className="space-y-0">
                      {[
                        {
                          num: '01',
                          title: {
                            fr: 'L’héritage ivoirien, la rigueur parisienne',
                            en: 'Ivorian heritage, Parisian rigor',
                          },
                          desc: {
                            fr: 'Pensée entre Abidjan et Paris, chaque forme associe la chaleur des teintes terreuses et la netteté des lignes architecturales.',
                            en: 'Shaped between Abidjan and Paris, every last unites warm earth tones with crisp architectural lines.',
                          },
                        },
                        {
                          num: '02',
                          title: {
                            fr: 'Cuirs pleine fleur & montages ressemelables',
                            en: 'Full-grain hides & resoleable builds',
                          },
                          desc: {
                            fr: 'Box-calf sélectionné, veau velours traité et cousus Blake ou Goodyear conçus pour traverser les années et être entretenus.',
                            en: 'Selected box-calf, water-repellent suede, and Blake or Goodyear stitching built to age gracefully and be resoled.',
                          },
                        },
                        {
                          num: '03',
                          title: {
                            fr: 'Patine main en séries raisonnées',
                            en: 'Hand burnishing in measured runs',
                          },
                          desc: {
                            fr: 'Plus de trente étapes de finition et de contrôle avant l’emballage en pochon coton numéroté.',
                            en: 'Over thirty finishing and inspection steps before packing in numbered cotton dust bags.',
                          },
                        },
                      ].map((chapter, idx) => (
                        <div key={chapter.num}>
                          <Reveal variant="line" delay={idx}>
                            <div className="h-px w-full bg-[#38251A]/12" />
                          </Reveal>
                          <Reveal variant="fade-up" delay={idx + 1} className="py-5">
                            <div className="flex items-baseline gap-4">
                              <span className="font-mono text-[12px] text-[#965A2B] font-medium shrink-0">
                                {chapter.num}
                              </span>
                              <div className="space-y-1">
                                <h3 className="font-display text-[22px] text-[#38251A] leading-snug">
                                  {chapter.title[locale]}
                                </h3>
                                <p className="text-[13.5px] text-[#63554A] leading-relaxed">
                                  {chapter.desc[locale]}
                                </p>
                              </div>
                            </div>
                          </Reveal>
                        </div>
                      ))}
                      <Reveal variant="line" delay={3}>
                        <div className="h-px w-full bg-[#38251A]/12" />
                      </Reveal>
                    </div>

                    <Reveal variant="fade-up" delay={2}>
                      <button
                        type="button"
                        onClick={() => handleNavigate('maison')}
                        className="group/btn inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13.5px] font-medium hover:bg-[#965A2B] transition-colors duration-300 cursor-pointer"
                      >
                        <span>
                          {locale === 'fr' ? 'Découvrir la Maison' : 'Discover the House'}
                        </span>
                        <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover/btn:translate-x-1" />
                      </button>
                    </Reveal>
                  </div>

                  <div className="lg:col-span-6 grid grid-cols-12 gap-4 items-end">
                    <Reveal variant="curtain" delay={1} className="col-span-8">
                      <ParallaxFrame
                        src={BRAND_HERO_SAVOIR_FAIRE}
                        alt={
                          locale === 'fr'
                            ? 'Savoir-faire cordonnier Astrani'
                            : 'Astrani shoemaking craft'
                        }
                        className="rounded-3xl aspect-[4/5] bg-[#38251A] shadow-[0_24px_50px_-28px_rgba(56,37,26,0.45)]"
                        intensity={28}
                      />
                    </Reveal>
                    <Reveal variant="curtain" delay={3} className="col-span-4 -mb-2 sm:-mb-6">
                      <ParallaxFrame
                        src={BRAND_CRAFT_IMAGE}
                        alt={
                          locale === 'fr'
                            ? 'Détail des finitions cuir Astrani'
                            : 'Astrani leather finishing detail'
                        }
                        className="rounded-2xl aspect-[3/4] bg-[#38251A] shadow-lg"
                        intensity={18}
                      />
                    </Reveal>
                  </div>
                </div>
              </div>
            </section>

            {/* Reassurance strip */}
            <section className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10 py-10">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {settings.reassuranceItems.map((item, idx) => (
                  <Reveal key={item.id} variant="fade-up" delay={idx}>
                    <div className="h-full bg-cream-soft rounded-3xl border border-transparent p-7 space-y-2.5 surface-card-hover transition-colors duration-200">
                      <ShieldCheck className="w-5 h-5 text-[#965A2B]" strokeWidth={1.7} />
                      <h3 className="font-display text-[24px] text-[#38251A]">{item.title[locale]}</h3>
                      <p className="text-[13.5px] text-[#63554A] leading-relaxed">
                        {item.description[locale]}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </section>

            {/* Heritage Quote — Paul & André (from astrani_ecommerce routes_index.tsx) */}
            <section className="max-w-[1100px] mx-auto px-5 sm:px-6 lg:px-10 py-14 text-center">
              <Reveal variant="fade-up">
                <blockquote className="space-y-5">
                  <p className="font-display italic text-[26px] sm:text-[34px] lg:text-[40px] leading-[1.3] text-[#38251A]">
                    {locale === 'fr'
                      ? "« Nous concevons des créations qui transcendent les tendances éphémères et offrent un morceau d'Afrique dans chaque confection. »"
                      : '“We craft pieces that transcend ephemeral trends and offer a piece of Africa in every creation.”'}
                  </p>
                  <footer className="text-[12px] uppercase tracking-[0.24em] text-[#965A2B] font-semibold">
                    {locale === 'fr' ? '— Paul & André, fondateurs' : '— Paul & André, founders'}
                  </footer>
                </blockquote>
              </Reveal>
            </section>

            {/* Partners strip */}
            {settings.partners.length > 0 && (
              <section className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10 py-8">
                <Reveal variant="fade-up">
                  <div className="bg-bone/65 rounded-3xl border border-transparent p-8 sm:p-10 space-y-6">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.18em] text-[#965A2B] font-semibold">
                          {locale === 'fr' ? 'Partenaires de confiance' : 'Trusted Partners'}
                        </p>
                        <h2 className="font-display text-[28px] sm:text-[32px] text-[#38251A]">
                          {locale === 'fr'
                            ? 'Un écosystème international solide'
                            : 'A resilient international ecosystem'}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleNavigate('partenaires')}
                        className="editorial-link text-[13px] font-medium text-[#965A2B] cursor-pointer"
                      >
                        {locale === 'fr' ? 'Voir tous les partenaires →' : 'View all partners →'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {settings.partners.map((partner, idx) => (
                        <Reveal key={partner.id} variant="fade-up" delay={idx}>
                          <div className="h-full bg-cream-soft rounded-2xl border border-transparent p-5 space-y-1 transition-colors duration-200 hover:bg-bone">
                            <p className="font-semibold text-[14.5px] text-[#38251A]">{partner.name}</p>
                            <p className="text-[12.5px] text-[#63554A]">{partner.role[locale]}</p>
                            <p className="text-[11px] uppercase tracking-wider text-[#965A2B] pt-1">
                              {partner.location}
                            </p>
                          </div>
                        </Reveal>
                      ))}
                    </div>
                  </div>
                </Reveal>
              </section>
            )}
          </div>
        )}

        {route === 'collection' && (
          <CollectionView
            products={products}
            locale={locale}
            currency={currency}
            fxRates={settings.currencyRates}
            genderFilter={genderFilter}
            onGenderFilterChange={setGenderFilter}
            favorites={favorites}
            onToggleFavorite={(id) => toggleFavorite(id)}
            onSelectProduct={setSelectedProduct}
            onQuickAdd={handleQuickAdd}
          />
        )}

        {route === 'promotions' && (
          <PromotionsView
            locale={locale}
            currency={currency}
            fxRates={settings.currencyRates}
            promotions={promotions}
            products={products}
            onSelectProduct={setSelectedProduct}
            onQuickAdd={handleQuickAdd}
          />
        )}

        {route === 'maison' && (
          <BrandView locale={locale} onExploreShop={() => handleSelectCollectionGender('all')} />
        )}

        {route === 'partenaires' && (
          <CmsPageView
            page={null}
            isPartnersView
            partners={settings.partners}
            locale={locale}
            onBack={() => handleNavigate('boutique')}
          />
        )}

        {route === 'page' && (
          <CmsPageView
            page={activeCmsPage}
            sizeGuides={settings.sizeGuides}
            locale={locale}
            onBack={() => handleNavigate('boutique')}
          />
        )}

        {route === 'livraison' && (
          <ShippingView
            locale={locale}
            currency={currency}
            fxRates={settings.currencyRates}
            warehouseMode={settings.warehouseMode}
            shippingZones={settings.shippingZones}
            orders={orders}
            onOpenInvoice={setInvoiceOrder}
          />
        )}

        {route === 'conseil' && (
          <ConciergeView locale={locale} products={products} settings={settings} />
        )}

        {route === 'compte' && (
          <AccountView
            locale={locale}
            currency={currency}
            fxRates={settings.currencyRates}
            products={products}
            onSelectProduct={setSelectedProduct}
            onOpenInvoice={setInvoiceOrder}
            onGoToShop={() => handleNavigate('boutique')}
          />
        )}

        {route === 'gestion' && (
          <BackOfficeView
            locale={locale}
            currency={currency}
            products={products}
            settings={settings}
            onProductsChanged={setProducts}
            onSettingsChanged={setSettings}
            onPagesChanged={setPages}
            onPromotionsChanged={setPromotions}
            onOpenInvoice={setInvoiceOrder}
            onRefreshStorefront={refreshStorefrontFromDb}
          />
        )}
      </main>

      <Footer
        locale={locale}
        onLocaleChange={setLocale}
        currency={currency}
        onCurrencyChange={setCurrency}
        onNavigate={handleNavigate}
        onSelectCollectionGender={handleSelectCollectionGender}
        onOpenCart={() => setCartOpen(true)}
        onOpenPage={handleOpenPage}
        onOpenGdpr={() => setGdprOpen(true)}
      />

      {/* Modals & Drawers */}
      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        products={products}
        locale={locale}
        currency={currency}
        fxRates={settings.currencyRates}
        onSelectProduct={setSelectedProduct}
      />

      <ProductDetailModal
        product={selectedProduct}
        locale={locale}
        currency={currency}
        warehouseMode={settings.warehouseMode}
        settings={settings}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        locale={locale}
        currency={currency}
        settings={settings}
        shippingZones={settings.shippingZones}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onOrderCreated={(ord) => setOrders((prev) => [ord, ...prev])}
        onOpenInvoice={setInvoiceOrder}
        onOpenGDPR={() => setGdprOpen(true)}
      />

      <InvoiceModal
        order={invoiceOrder}
        locale={locale}
        onClose={() => setInvoiceOrder(null)}
      />

      <GDPRModal
        open={gdprOpen}
        locale={locale}
        preferences={gdprPrefs}
        onSave={setGdprPrefs}
        onClose={() => setGdprOpen(false)}
      />

      {authError && route !== 'compte' && route !== 'gestion' && (
        <div
          role="alert"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,560px)] rounded-2xl bg-[#38251A] text-[#FAF6EE] border border-[#D9B24C]/40 px-5 py-3.5 shadow-2xl flex items-start gap-3 animate-modal-in no-print"
        >
          <p className="flex-1 text-[12.5px] leading-relaxed">
            {authError.code === 'auth/unauthorized-domain'
              ? locale === 'fr'
                ? `Domaine non autorisé pour la connexion Google. Ajoutez « ${authError.domain} » dans Firebase Console → Authentication → Settings → Authorized domains (${authError.projectId}).`
                : `Domain not authorized for Google sign-in. Add "${authError.domain}" in Firebase Console → Authentication → Settings → Authorized domains (${authError.projectId}).`
              : authError.code === 'auth/popup-blocked'
              ? locale === 'fr'
                ? 'Fenêtre de connexion bloquée par le navigateur. Autorisez les pop-ups puis réessayez.'
                : 'Sign-in popup blocked by browser. Allow pop-ups and try again.'
              : locale === 'fr'
              ? `Connexion impossible (${authError.code}).`
              : `Sign-in failed (${authError.code}).`}
          </p>
          <button
            type="button"
            onClick={clearAuthError}
            aria-label={locale === 'fr' ? 'Fermer' : 'Dismiss'}
            className="text-[#D9B24C] hover:text-white cursor-pointer shrink-0 pt-0.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
export default App;
