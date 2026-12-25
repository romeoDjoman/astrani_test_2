import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Download,
  FileText,
  Globe2,
  Image as ImageIcon,
  LayoutDashboard,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  Package,
  Plus,
  RotateCcw,
  Save,
  Settings,
  ShoppingBag,
  ShieldAlert,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  deleteCmsPageInDb,
  deleteProductInDb,
  deletePromoCodeInDb,
  deletePromotionInDb,
  deleteReviewInDb,
  fetchAllOrdersForAdmin,
  fetchAllPagesForAdmin,
  fetchAllPromoCodesFromDb,
  fetchAllReturnsForAdmin,
  fetchAllReviewsForAdmin,
  fetchContactMessagesForAdmin,
  fetchNewsletterForAdmin,
  fetchPromotionsFromDb,
  saveCmsPageToDb,
  savePromoCodeToDb,
  savePromotionToDb,
  saveSiteSettingsToDb,
  seedDefaultsToFirestore,
  setReviewApprovalInDb,
  updateContactStatusInDb,
  updateOrderReturnInDb,
  updateOrderStatusInDb,
  upsertProductInDb,
} from '../lib/firestoreService';
import {
  BUYER_PERSONAS,
  COMPETITIVE_BENCHMARK,
  PAYMENT_PROVIDERS,
  SEO_KEYWORDS,
} from '../data/operations';
import {
  INITIAL_CMS_PAGES,
  INITIAL_PROMO_CODES,
  INITIAL_PROMOTIONS,
  MediaAssetItem,
  REPOSITORY_MEDIA_LIBRARY,
} from '../data/defaults';
import {
  CmsPage,
  ContactMessage,
  Currency,
  Locale,
  NewsletterSubscriber,
  OrderRecord,
  OrderReturn,
  OrderStatus,
  Product,
  ProductCategory,
  ProductReview,
  PromoCode,
  PromotionCampaign,
  SiteSettings,
  WarehouseMode,
} from '../types/astrani';
import {
  CATEGORY_LABELS,
  formatPrice,
  ORDER_STATUS_LABELS,
  slugify,
  WAREHOUSE_LABELS,
} from '../utils/format';

interface BackOfficeViewProps {
  locale: Locale;
  currency: Currency;
  products: Product[];
  settings: SiteSettings;
  onProductsChanged: (next: Product[]) => void;
  onSettingsChanged: (next: SiteSettings) => void;
  onPagesChanged: (next: CmsPage[]) => void;
  onPromotionsChanged: (next: PromotionCampaign[]) => void;
  onOpenInvoice: (order: OrderRecord) => void;
  onRefreshStorefront: () => Promise<void>;
}

type AdminSection =
  | 'overview'
  | 'catalog'
  | 'media'
  | 'orders'
  | 'returns'
  | 'marketing'
  | 'reviews'
  | 'community'
  | 'cms'
  | 'settings'
  | 'international';

const NAV_ITEMS: { id: AdminSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Vue d’ensemble', icon: LayoutDashboard },
  { id: 'catalog', label: 'Catalogue & Stocks', icon: ShoppingBag },
  { id: 'media', label: 'Collections & Médias', icon: ImageIcon },
  { id: 'orders', label: 'Commandes', icon: Package },
  { id: 'returns', label: 'Retours clients', icon: RotateCcw },
  { id: 'marketing', label: 'Promos & Codes', icon: Megaphone },
  { id: 'reviews', label: 'Modération avis', icon: Star },
  { id: 'community', label: 'Newsletter & Messages', icon: Mail },
  { id: 'cms', label: 'Pages CMS', icon: FileText },
  { id: 'settings', label: 'Paramètres du site', icon: Settings },
  { id: 'international', label: 'Paiements, Logistique & Stratégie', icon: Globe2 },
];

export function BackOfficeView({
  locale,
  currency,
  products,
  settings,
  onProductsChanged,
  onSettingsChanged,
  onPagesChanged,
  onPromotionsChanged,
  onOpenInvoice,
  onRefreshStorefront,
}: BackOfficeViewProps) {
  const { user, isAdmin, authReady, authError, signIn } = useAuth();
  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [returnsList, setReturnsList] = useState<OrderReturn[]>([]);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>(INITIAL_PROMO_CODES);
  const [promotions, setPromotions] = useState<PromotionCampaign[]>(INITIAL_PROMOTIONS);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [pages, setPages] = useState<CmsPage[]>(INITIAL_CMS_PAGES);
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [catalogFilter, setCatalogFilter] = useState<'all' | Product['gender']>('all');
  const [mediaGroup, setMediaGroup] = useState<'all' | MediaAssetItem['group']>('all');

  // Product editor state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [newPromo, setNewPromo] = useState<PromoCode>({
    id: '',
    code: '',
    description: '',
    type: 'percentage',
    value: 10,
    minCartEur: 150,
    expiryDate: '2027-12-31',
    isActive: true,
  });
  const [newCampaign, setNewCampaign] = useState({
    titleFr: '',
    titleEn: '',
    descFr: '',
    badgeFr: 'Offre limitée',
    promoCode: '',
    imageUrl: '/src/assets/brand/hero-134A0573.jpg',
    endDate: '2027-06-30',
  });
  const [editingPage, setEditingPage] = useState<CmsPage | null>(null);
  const [intlTab, setIntlTab] = useState<'payments' | 'logistics' | 'compliance' | 'strategy'>('payments');
  const [gatewayStatus, setGatewayStatus] = useState<{
    stripeConfigured: boolean;
    stripeMode: 'live' | 'test' | 'unconfigured';
    stripeWebhookConfigured: boolean;
    cinetpayConfigured: boolean;
    cinetpayMode?: 'live' | 'test' | 'unconfigured';
    cinetpayWebhookSecretConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const notify = (msg: string) => {
    setErrorMsg(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const fail = (err: unknown) => {
    setErrorMsg(err instanceof Error ? err.message : 'Une erreur est survenue.');
  };

  const loadAdminData = async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const [ords, rets, pcs, camps, revs, subs, msgs, pgs] = await Promise.all([
        fetchAllOrdersForAdmin(),
        fetchAllReturnsForAdmin(),
        fetchAllPromoCodesFromDb(),
        fetchPromotionsFromDb(),
        fetchAllReviewsForAdmin(),
        fetchNewsletterForAdmin(),
        fetchContactMessagesForAdmin(),
        fetchAllPagesForAdmin(),
      ]);
      const mergedPagesMap = new Map<string, CmsPage>();
      for (const p of INITIAL_CMS_PAGES) mergedPagesMap.set(p.slug, p);
      for (const p of pgs) mergedPagesMap.set(p.slug, p);
      const mergedPages = Array.from(mergedPagesMap.values());
      const resolvedPromos = pcs.length > 0 ? pcs : INITIAL_PROMO_CODES;
      const resolvedCampaigns = camps.length > 0 ? camps : INITIAL_PROMOTIONS;

      setOrders(ords);
      setReturnsList(rets);
      setPromoCodes(resolvedPromos);
      setPromotions(resolvedCampaigns);
      setReviews(revs);
      setSubscribers(subs);
      setMessages(msgs);
      setPages(mergedPages);
      onPromotionsChanged(resolvedCampaigns);
      onPagesChanged(mergedPages);
    } catch (err) {
      fail(err);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
      fetch('/api/payments/status')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) setGatewayStatus(data);
        })
        .catch(() => setGatewayStatus(null));
    }
  }, [isAdmin]);

  if (!authReady) {
    return (
      <div className="max-w-lg mx-auto py-24 px-6 text-center text-[#63554A]">
        Chargement de l’espace Gestion…
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <section className="max-w-[600px] mx-auto px-6 py-20 animate-page-reveal">
        <div className="bg-cream-soft rounded-3xl border border-transparent p-8 sm:p-12 text-center space-y-6">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#EFE8DC] flex items-center justify-center text-[#965A2B]">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#965A2B] font-semibold">
              Back-Office Sécurisé
            </p>
            <h1 className="font-display text-[32px] text-[#38251A] leading-tight">
              Accès réservé aux administrateurs
            </h1>
            <p className="text-[14px] text-[#63554A] leading-relaxed">
              {user
                ? `Connecté en tant que ${user.email}, ce compte ne dispose pas des droits d’administration Firestore. Connectez-vous avec le compte administrateur autorisé (cra.djoman@gmail.com) ou ajoutez votre UID dans la collection admins.`
                : 'Connectez-vous avec votre compte Google administrateur (cra.djoman@gmail.com) pour gérer le catalogue, les commandes, les promotions et les paramètres Firestore.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => signIn()}
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[14px] font-medium hover:bg-[#965A2B] transition-colors cursor-pointer"
          >
            <span>{user ? 'Changer de compte Google' : 'Se connecter avec Google'}</span>
          </button>
          {authError && (
            <div
              role="alert"
              className="rounded-2xl border border-[#965A2B]/30 bg-[#FAF6EE] px-4 py-3 text-left text-[12.5px] leading-relaxed text-[#38251A]"
            >
              {authError.code === 'auth/unauthorized-domain' ? (
                <p>
                  Connexion Google bloquée sur ce domaine. Ajoutez « {authError.domain} » dans
                  Firebase Console → Authentication → Settings → Authorized domains (projet{' '}
                  {authError.projectId}).
                </p>
              ) : (
                <p>Impossible de vous connecter pour le moment ({authError.code}).</p>
              )}
            </div>
          )}
        </div>
      </section>
    );
  }

  const totalRevenueEur = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.totalEur, 0);
  const pendingReviewsCount = reviews.filter((r) => !r.isApproved).length;
  const openReturnsCount = returnsList.filter((r) => r.status === 'pending').length;

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      await seedDefaultsToFirestore();
      await onRefreshStorefront();
      await loadAdminData();
      notify('Base Firestore initialisée avec succès (catalogue, promos, pages CMS et paramètres).');
    } catch (err) {
      fail(err);
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveSettings = async (next: SiteSettings = draftSettings) => {
    try {
      await saveSiteSettingsToDb(next);
      setDraftSettings(next);
      onSettingsChanged(next);
      notify('Paramètres du site enregistrés dans Firestore.');
    } catch (err) {
      fail(err);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      const prepared: Product = {
        ...editingProduct,
        id: editingProduct.id || slugify(editingProduct.name.fr),
        slug: slugify(editingProduct.slug || editingProduct.name.fr),
      };
      await upsertProductInDb(prepared);
      const exists = products.some((p) => p.id === prepared.id);
      const next = exists
        ? products.map((p) => (p.id === prepared.id ? prepared : p))
        : [prepared, ...products];
      onProductsChanged(next);
      setEditingProduct(null);
      notify('Produit sauvegardé dans Firestore.');
    } catch (err) {
      fail(err);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await deleteProductInDb(id);
      onProductsChanged(products.filter((p) => p.id !== id));
      notify('Produit supprimé.');
    } catch (err) {
      fail(err);
    }
  };

  const handleOrderStatus = async (order: OrderRecord, status: OrderStatus) => {
    try {
      await updateOrderStatusInDb(order, status, `Statut mis à jour : ${ORDER_STATUS_LABELS[status].fr}`);
      await loadAdminData();
      notify(`Commande ${order.reference} passée en « ${ORDER_STATUS_LABELS[status].fr} ».`);
    } catch (err) {
      fail(err);
    }
  };

  const handleReturnDecision = async (
    ret: OrderReturn,
    status: OrderReturn['status'],
    adminNotes: string
  ) => {
    try {
      await updateOrderReturnInDb(ret.id, status, adminNotes);
      setReturnsList((prev) =>
        prev.map((r) => (r.id === ret.id ? { ...r, status, adminNotes } : r))
      );
      notify(`Retour ${ret.orderReference} mis à jour.`);
    } catch (err) {
      fail(err);
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromo.code.trim()) return;
    try {
      const code = newPromo.code.trim().toUpperCase();
      await savePromoCodeToDb({ ...newPromo, id: code, code });
      await loadAdminData();
      setNewPromo({
        id: '',
        code: '',
        description: '',
        type: 'percentage',
        value: 10,
        minCartEur: 150,
        expiryDate: '2027-12-31',
        isActive: true,
      });
      notify(`Code promo ${code} enregistré.`);
    } catch (err) {
      fail(err);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampaign.titleFr.trim()) return;
    try {
      const id = slugify(newCampaign.titleFr);
      await savePromotionToDb({
        id,
        slug: id,
        title: { fr: newCampaign.titleFr, en: newCampaign.titleEn || newCampaign.titleFr },
        description: { fr: newCampaign.descFr, en: newCampaign.descFr },
        badge: { fr: newCampaign.badgeFr, en: newCampaign.badgeFr },
        promoCode: newCampaign.promoCode.trim().toUpperCase() || null,
        imageUrl: newCampaign.imageUrl || '/src/assets/brand/hero-134A0573.jpg',
        endDate: newCampaign.endDate || null,
        isActive: true,
      });
      await loadAdminData();
      setNewCampaign({
        titleFr: '',
        titleEn: '',
        descFr: '',
        badgeFr: 'Offre limitée',
        promoCode: '',
        imageUrl: '/src/assets/brand/hero-134A0573.jpg',
        endDate: '2027-06-30',
      });
      notify('Campagne promotionnelle créée.');
    } catch (err) {
      fail(err);
    }
  };

  const handleCopyNewsletterCsv = () => {
    const csv = ['email,locale,date', ...subscribers.map((s) => `${s.email},${s.locale},${s.createdAt}`)].join('\n');
    navigator.clipboard?.writeText(csv).catch(() => {});
    notify('Liste des abonnés copiée au format CSV.');
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPage) return;
    try {
      await saveCmsPageToDb(editingPage);
      await loadAdminData();
      setEditingPage(null);
      notify('Page CMS enregistrée.');
    } catch (err) {
      fail(err);
    }
  };

  const startNewProduct = () => {
    setEditingProduct({
      id: `prod_${Date.now()}`,
      sku: `AST-NEW-${Math.floor(100 + Math.random() * 899)}`,
      collection: 'Collection 01',
      gender: 'homme',
      category: 'mocassins',
      name: { fr: '', en: '' },
      subtitle: { fr: '', en: '' },
      description: { fr: '', en: '' },
      material: { fr: 'Cuir de veau pleine fleur', en: 'Full-grain calfskin' },
      construction: { fr: 'Cousu Blake', en: 'Blake stitched' },
      originNote: { fr: 'Conception Abidjan / Atelier partenaire', en: 'Abidjan design / Partner atelier' },
      priceEur: 320,
      salePriceEur: null,
      stock: 12,
      featured: false,
      hsCode: '6403.59',
      weightGrams: 820,
      image: '/src/assets/brand/moc-noir.jpg',
      lifestyleImage: '',
      colorways: [{ id: 'noir', name: { fr: 'Noir intense', en: 'Obsidian black' }, hex: '#141413' }],
      sizes: ['40', '41', '42', '43', '44'],
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 animate-page-reveal">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <aside className="lg:w-64 shrink-0">
          <div className="flex items-center justify-between lg:hidden mb-3">
            <span className="font-display text-[22px] text-[#38251A]">Espace Gestion</span>
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="p-2 rounded-full bg-white border border-[#38251A]/10 cursor-pointer"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
          <div
            className={`${
              mobileNavOpen ? 'block' : 'hidden'
            } lg:block bg-[#38251A] text-[#FAF6EE] rounded-3xl p-4 space-y-1 shadow-md sticky top-24`}
          >
            <div className="px-3 py-3 border-b border-white/10 mb-2">
              <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#D9B24C] font-semibold">
                Maison Astrani
              </p>
              <p className="font-display text-[22px] leading-tight">Back-Office</p>
              <p className="text-[11.5px] text-[#D6C9B8] truncate mt-0.5">{user.email}</p>
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-[13px] font-medium transition-colors text-left cursor-pointer ${
                    active
                      ? 'bg-[#FAF6EE] text-[#38251A]'
                      : 'text-[#E5DACB] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.7} />
                  <span className="truncate">{item.label}</span>
                  {item.id === 'reviews' && pendingReviewsCount > 0 && (
                    <span className="ml-auto px-1.5 py-0.5 rounded-full bg-[#D9B24C] text-[#241913] text-[10px] font-bold">
                      {pendingReviewsCount}
                    </span>
                  )}
                  {item.id === 'returns' && openReturnsCount > 0 && (
                    <span className="ml-auto px-1.5 py-0.5 rounded-full bg-[#D9B24C] text-[#241913] text-[10px] font-bold">
                      {openReturnsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 space-y-6">
          {notice && (
            <div className="rounded-2xl bg-[#EFE8DC] border border-[#965A2B]/30 px-5 py-3 text-[13.5px] text-[#38251A] flex items-center gap-2">
              <Check className="w-4 h-4 text-[#965A2B]" />
              <span>{notice}</span>
            </div>
          )}
          {errorMsg && (
            <div className="rounded-2xl bg-red-50 border border-red-200 px-5 py-3 text-[13.5px] text-red-800">
              {errorMsg}
            </div>
          )}

          {/* OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-cream-soft rounded-3xl border border-transparent p-6">
                <div>
                  <h1 className="font-display text-[30px] text-[#38251A]">Tableau de bord</h1>
                  <p className="text-[13.5px] text-[#63554A]">
                    Données temps réel synchronisées avec Cloud Firestore.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSeedDatabase}
                  disabled={seeding}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#965A2B] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#38251A] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Database className="w-4 h-4" />
                  <span>
                    {seeding ? 'Initialisation…' : 'Initialiser la base Firestore'}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    label: 'Chiffre d’affaires',
                    value: formatPrice(totalRevenueEur, currency, locale, settings.currencyRates),
                  },
                  { label: 'Commandes', value: String(orders.length) },
                  { label: 'Produits actifs', value: String(products.length) },
                  { label: 'Avis à modérer', value: String(pendingReviewsCount) },
                  { label: 'Retours en attente', value: String(openReturnsCount) },
                  { label: 'Abonnés newsletter', value: String(subscribers.length) },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-cream-soft rounded-2xl border border-transparent p-5 space-y-1"
                  >
                    <p className="text-[12px] text-[#63554A]">{kpi.label}</p>
                    <p className="font-display text-[28px] text-[#38251A] tabular-nums">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4">
                <h2 className="font-display text-[22px] text-[#38251A]">Dernières commandes</h2>
                {loadingData ? (
                  <p className="text-[13px] text-[#63554A]">Chargement…</p>
                ) : orders.length === 0 ? (
                  <p className="text-[13px] text-[#63554A]">Aucune commande enregistrée.</p>
                ) : (
                  <div className="divide-y divide-[#38251A]/8 text-[13.5px]">
                    {orders.slice(0, 6).map((ord) => (
                      <div key={ord.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-mono font-semibold text-[#38251A]">{ord.reference}</p>
                          <p className="text-[12px] text-[#63554A]">
                            {ord.customerName} · {ord.city} ({ord.countryCode})
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="px-2.5 py-1 rounded-full bg-[#EFE8DC] text-[11.5px] font-medium text-[#38251A]">
                            {ORDER_STATUS_LABELS[ord.status][locale]}
                          </span>
                          <span className="font-semibold tabular-nums">
                            {formatPrice(ord.totalEur, currency, locale, settings.currencyRates)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CATALOG */}
          {section === 'catalog' && (() => {
            const visibleCatalog = products.filter(
              (p) => catalogFilter === 'all' || p.gender === catalogFilter
            );
            return (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-[30px] text-[#38251A]">Catalogue & Stocks</h1>
                    <p className="text-[13px] text-[#63554A]">
                      {products.length} modèles chargés depuis la collection ASTRANI.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSection('media')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#EFE8DC] text-[#38251A] text-[13px] font-medium hover:bg-[#E4D9C7] cursor-pointer"
                    >
                      <ImageIcon className="w-4 h-4" />
                      <span>Galerie du dépôt</span>
                    </button>
                    <button
                      type="button"
                      onClick={startNewProduct}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Nouveau produit</span>
                    </button>
                  </div>
                </div>

                {/* Gender Filter Bar */}
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      ['all', `Tout (${products.length})`],
                      ['homme', `Homme (${products.filter((p) => p.gender === 'homme').length})`],
                      ['femme', `Femme (${products.filter((p) => p.gender === 'femme').length})`],
                      ['unisex', `Mixte (${products.filter((p) => p.gender === 'unisex').length})`],
                    ] as ['all' | Product['gender'], string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCatalogFilter(val)}
                      className={`px-4 py-1.5 rounded-full text-[12.5px] font-medium transition-colors cursor-pointer ${
                        catalogFilter === val
                          ? 'bg-[#38251A] text-[#FAF6EE]'
                          : 'bg-bone/65 text-[#38251A] hover:bg-bone'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {editingProduct && (
                  <form
                    onSubmit={handleSaveProduct}
                    className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-5"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-[22px] text-[#38251A]">Éditer le modèle</h2>
                      <button
                        type="button"
                        onClick={() => setEditingProduct(null)}
                        className="p-2 rounded-full hover:bg-[#EFE8DC] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Live Studio & Lifestyle Preview */}
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-20 h-20 rounded-2xl overflow-hidden bg-bone shrink-0">
                          {editingProduct.image ? (
                            <img
                              src={editingProduct.image}
                              alt={editingProduct.name.fr || 'Aperçu'}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#63554A] text-[11px]">
                              Aucune
                            </div>
                          )}
                        </div>
                        <div className="text-[12px] text-[#63554A]">
                          <p className="font-medium text-[#38251A]">Photo principale</p>
                          <p className="font-mono text-[11px] truncate max-w-[200px]">
                            {editingProduct.image || '—'}
                          </p>
                        </div>
                      </div>
                      {editingProduct.lifestyleImage && (
                        <div className="flex items-center gap-3">
                          <div className="w-20 h-20 rounded-2xl overflow-hidden bg-bone shrink-0">
                            <img
                              src={editingProduct.lifestyleImage}
                              alt="Portée"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="text-[12px] text-[#63554A]">
                            <p className="font-medium text-[#38251A]">Photo portée</p>
                            <p className="font-mono text-[11px] truncate max-w-[200px]">
                              {editingProduct.lifestyleImage}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-[13px]">
                      <input
                        required
                        placeholder="Nom (FR)"
                        value={editingProduct.name.fr}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            name: { ...editingProduct.name, fr: e.target.value },
                          })
                        }
                        className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                      />
                      <input
                        placeholder="Nom (EN)"
                        value={editingProduct.name.en}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            name: { ...editingProduct.name, en: e.target.value },
                          })
                        }
                        className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                      />
                      <input
                        required
                        placeholder="SKU"
                        value={editingProduct.sku}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, sku: e.target.value.toUpperCase() })
                        }
                        className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2 font-mono"
                      />
                      <select
                        value={editingProduct.category}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            category: e.target.value as ProductCategory,
                          })
                        }
                        className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                      >
                        {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((cat) => (
                          <option key={cat} value={cat}>
                            {CATEGORY_LABELS[cat].fr}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editingProduct.gender}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            gender: e.target.value as Product['gender'],
                          })
                        }
                        className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                      >
                        <option value="homme">Homme</option>
                        <option value="femme">Femme</option>
                        <option value="unisex">Mixte</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        placeholder="Prix EUR"
                        value={editingProduct.priceEur}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, priceEur: Number(e.target.value) })
                        }
                        className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="Prix promo EUR (optionnel)"
                        value={editingProduct.salePriceEur ?? ''}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            salePriceEur: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="Stock"
                        value={editingProduct.stock}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                        }
                        className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                      />
                      <input
                        placeholder="URL photo studio"
                        value={editingProduct.image || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, image: e.target.value })
                        }
                        className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                      />
                      <input
                        placeholder="URL photo portée / lifestyle"
                        value={editingProduct.lifestyleImage || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, lifestyleImage: e.target.value })
                        }
                        className="sm:col-span-2 lg:col-span-3 rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                      />
                    </div>

                    {/* Visual Media Picker from Repository */}
                    <div className="space-y-2">
                      <p className="text-[12px] font-medium text-[#38251A]">
                        Choisir rapidement une photo principale du dépôt :
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {REPOSITORY_MEDIA_LIBRARY.filter((m) => m.group !== 'marque').map((asset) => {
                          const selected = editingProduct.image === asset.src;
                          return (
                            <button
                              key={asset.id}
                              type="button"
                              title={asset.label}
                              onClick={() =>
                                setEditingProduct({ ...editingProduct, image: asset.src })
                              }
                              className={`w-14 h-14 rounded-xl overflow-hidden cursor-pointer transition-opacity ${
                                selected
                                  ? 'ring-2 ring-[#965A2B] opacity-100'
                                  : 'opacity-70 hover:opacity-100'
                              }`}
                            >
                              <img
                                src={asset.src}
                                alt={asset.label}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      placeholder="Description (FR)"
                      value={editingProduct.description.fr}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          description: {
                            ...editingProduct.description,
                            fr: e.target.value,
                            en: editingProduct.description.en || e.target.value,
                          },
                        })
                      }
                      className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] p-3 text-[13px]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingProduct(null)}
                        className="px-4 py-2 rounded-full border border-[#38251A]/15 text-[13px] cursor-pointer"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        Enregistrer
                      </button>
                    </div>
                  </form>
                )}

                <div className="bg-cream-soft rounded-3xl border border-transparent overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[13px]">
                      <thead className="bg-[#FAF6EE] text-[11.5px] uppercase tracking-wider text-[#63554A]">
                        <tr>
                          <th className="px-4 py-3 font-medium">Produit</th>
                          <th className="px-4 py-3 font-medium">Collection</th>
                          <th className="px-4 py-3 font-medium">Prix</th>
                          <th className="px-4 py-3 font-medium">Stock</th>
                          <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#38251A]/8">
                        {visibleCatalog.map((p) => (
                          <tr key={p.id} className="hover:bg-bone/45 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-xl overflow-hidden bg-bone shrink-0">
                                  {p.image && (
                                    <img
                                      src={p.image}
                                      alt={p.name.fr}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#38251A] truncate max-w-[260px]">
                                    {p.name.fr}
                                  </p>
                                  <p className="text-[11px] font-mono text-[#63554A]">
                                    {p.sku} · {CATEGORY_LABELS[p.category].fr}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-[#63554A] text-[12.5px]">
                              {p.collection}
                            </td>
                            <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                              {p.salePriceEur && p.salePriceEur < p.priceEur ? (
                                <span>
                                  <strong className="text-[#965A2B]">{p.salePriceEur} €</strong>{' '}
                                  <span className="line-through text-[#63554A]">{p.priceEur} €</span>
                                </span>
                              ) : (
                                `${p.priceEur} €`
                              )}
                            </td>
                            <td className="px-4 py-3 tabular-nums">{p.stock}</td>
                            <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setEditingProduct(p)}
                                className="px-3 py-1 rounded-full bg-[#EFE8DC] text-[#38251A] text-[12px] font-medium hover:bg-[#38251A] hover:text-[#FAF6EE] cursor-pointer"
                              >
                                Modifier
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p.id)}
                                className="p-1.5 rounded-full text-[#63554A] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* COLLECTIONS & MÉDIAS (Repository Images, Hero Slides, Marquee, Reassurance, Partners) */}
          {section === 'media' && (() => {
            const visibleAssets = REPOSITORY_MEDIA_LIBRARY.filter(
              (a) => mediaGroup === 'all' || a.group === mediaGroup
            );
            return (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="font-display text-[30px] text-[#38251A]">
                      Collections, Contenus & Médias
                    </h1>
                    <p className="text-[13px] text-[#63554A]">
                      Visuels authentiques, diapositives Hero, bandeau défilant, réassurance et partenaires issus du dépôt ASTRANI.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSaveSettings()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Enregistrer les modifications</span>
                  </button>
                </div>

                {/* Hero Slides Editor */}
                <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-[22px] text-[#38251A]">
                      Diapositives Hero ({draftSettings.heroSlides.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftSettings({
                          ...draftSettings,
                          heroSlides: [
                            ...draftSettings.heroSlides,
                            {
                              id: `slide-${Date.now()}`,
                              kicker: { fr: 'NOUVELLE ÉDITION', en: 'NEW EDITION' },
                              title: { fr: 'Nouvelle Silhouette.', en: 'New Silhouette.' },
                              subtitle: {
                                fr: 'Cuirs pleine fleur façonnés à la main en Côte d’Ivoire.',
                                en: "Full-grain leather handcrafted in Côte d'Ivoire.",
                              },
                              ctaLabel: { fr: 'Découvrir la collection', en: 'Explore the collection' },
                              image: '/src/assets/brand/hero-moccasin.jpg',
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EFE8DC] text-[#38251A] text-[12.5px] font-medium hover:bg-[#38251A] hover:text-[#FAF6EE] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Ajouter
                    </button>
                  </div>

                  <div className="space-y-4">
                    {draftSettings.heroSlides.map((slide, idx) => (
                      <div
                        key={slide.id}
                        className="rounded-2xl bg-[#FAF6EE] p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
                      >
                        <div className="md:col-span-3 space-y-2">
                          <div className="aspect-[4/3] rounded-xl overflow-hidden bg-bone">
                            <img
                              src={slide.image}
                              alt={slide.title.fr}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-bottom"
                            />
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {REPOSITORY_MEDIA_LIBRARY.filter(
                              (m) => m.group === 'hero' || m.group === 'collection'
                            )
                              .slice(0, 6)
                              .map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  title={m.label}
                                  onClick={() => {
                                    const next = [...draftSettings.heroSlides];
                                    next[idx] = { ...slide, image: m.src };
                                    setDraftSettings({ ...draftSettings, heroSlides: next });
                                  }}
                                  className={`w-9 h-9 rounded-lg overflow-hidden cursor-pointer ${
                                    slide.image === m.src
                                      ? 'ring-2 ring-[#965A2B]'
                                      : 'opacity-65 hover:opacity-100'
                                  }`}
                                >
                                  <img
                                    src={m.src}
                                    alt={m.label}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              ))}
                          </div>
                        </div>
                        <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                          <input
                            value={slide.kicker.fr}
                            onChange={(e) => {
                              const next = [...draftSettings.heroSlides];
                              next[idx] = {
                                ...slide,
                                kicker: { ...slide.kicker, fr: e.target.value },
                              };
                              setDraftSettings({ ...draftSettings, heroSlides: next });
                            }}
                            placeholder="Surtitre (FR)"
                            className="rounded-xl border border-[#38251A]/15 bg-white px-3 py-2"
                          />
                          <input
                            value={slide.ctaLabel.fr}
                            onChange={(e) => {
                              const next = [...draftSettings.heroSlides];
                              next[idx] = {
                                ...slide,
                                ctaLabel: { ...slide.ctaLabel, fr: e.target.value },
                              };
                              setDraftSettings({ ...draftSettings, heroSlides: next });
                            }}
                            placeholder="Label bouton (FR)"
                            className="rounded-xl border border-[#38251A]/15 bg-white px-3 py-2"
                          />
                          <input
                            value={slide.title.fr}
                            onChange={(e) => {
                              const next = [...draftSettings.heroSlides];
                              next[idx] = {
                                ...slide,
                                title: { ...slide.title, fr: e.target.value },
                              };
                              setDraftSettings({ ...draftSettings, heroSlides: next });
                            }}
                            placeholder="Titre principal (FR)"
                            className="sm:col-span-2 rounded-xl border border-[#38251A]/15 bg-white px-3 py-2 font-semibold"
                          />
                          <textarea
                            rows={2}
                            value={slide.subtitle.fr}
                            onChange={(e) => {
                              const next = [...draftSettings.heroSlides];
                              next[idx] = {
                                ...slide,
                                subtitle: { ...slide.subtitle, fr: e.target.value },
                              };
                              setDraftSettings({ ...draftSettings, heroSlides: next });
                            }}
                            placeholder="Description (FR)"
                            className="sm:col-span-2 rounded-xl border border-[#38251A]/15 bg-white p-3"
                          />
                          <div className="sm:col-span-2 flex justify-between items-center">
                            <span className="font-mono text-[11px] text-[#63554A] truncate">
                              {slide.image}
                            </span>
                            {draftSettings.heroSlides.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftSettings({
                                    ...draftSettings,
                                    heroSlides: draftSettings.heroSlides.filter(
                                      (s) => s.id !== slide.id
                                    ),
                                  })
                                }
                                className="inline-flex items-center gap-1 text-[12px] text-red-700 hover:underline cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Retirer
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Marquee Phrases */}
                <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-[22px] text-[#38251A]">
                      Bandeau défilant (Marquee)
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftSettings({
                          ...draftSettings,
                          marqueeItems: [
                            ...draftSettings.marqueeItems,
                            { fr: 'NOUVELLE PHRASE', en: 'NEW PHRASE' },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EFE8DC] text-[#38251A] text-[12px] font-medium cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Phrase
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-[13px]">
                    {draftSettings.marqueeItems.map((m, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          value={m.fr}
                          onChange={(e) => {
                            const next = [...draftSettings.marqueeItems];
                            next[idx] = { ...m, fr: e.target.value };
                            setDraftSettings({ ...draftSettings, marqueeItems: next });
                          }}
                          className="flex-1 rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2 uppercase tracking-wide text-[12px]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraftSettings({
                              ...draftSettings,
                              marqueeItems: draftSettings.marqueeItems.filter((_, i) => i !== idx),
                            })
                          }
                          className="p-2 text-[#63554A] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reassurance & Partners */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4">
                    <h2 className="font-display text-[22px] text-[#38251A]">Réassurance Accueil</h2>
                    <div className="space-y-3 text-[13px]">
                      {draftSettings.reassuranceItems.map((item, idx) => (
                        <div key={item.id} className="rounded-2xl bg-[#FAF6EE] p-4 space-y-2">
                          <input
                            value={item.title.fr}
                            onChange={(e) => {
                              const next = [...draftSettings.reassuranceItems];
                              next[idx] = {
                                ...item,
                                title: { ...item.title, fr: e.target.value },
                              };
                              setDraftSettings({ ...draftSettings, reassuranceItems: next });
                            }}
                            className="w-full rounded-xl border border-[#38251A]/15 bg-white px-3 py-1.5 font-semibold"
                          />
                          <input
                            value={item.description.fr}
                            onChange={(e) => {
                              const next = [...draftSettings.reassuranceItems];
                              next[idx] = {
                                ...item,
                                description: { ...item.description, fr: e.target.value },
                              };
                              setDraftSettings({ ...draftSettings, reassuranceItems: next });
                            }}
                            className="w-full rounded-xl border border-[#38251A]/15 bg-white px-3 py-1.5 text-[12.5px]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-[22px] text-[#38251A]">Partenaires</h2>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftSettings({
                            ...draftSettings,
                            partners: [
                              ...draftSettings.partners,
                              {
                                id: `p-${Date.now()}`,
                                name: 'Nouveau partenaire',
                                role: { fr: 'Partenaire stratégique', en: 'Strategic partner' },
                                location: 'Abidjan',
                              },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EFE8DC] text-[#38251A] text-[12px] font-medium cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Ajouter
                      </button>
                    </div>
                    <div className="space-y-3 text-[13px]">
                      {draftSettings.partners.map((partner, idx) => (
                        <div key={partner.id} className="rounded-2xl bg-[#FAF6EE] p-4 space-y-2">
                          <div className="flex gap-2">
                            <input
                              value={partner.name}
                              onChange={(e) => {
                                const next = [...draftSettings.partners];
                                next[idx] = { ...partner, name: e.target.value };
                                setDraftSettings({ ...draftSettings, partners: next });
                              }}
                              className="flex-1 rounded-xl border border-[#38251A]/15 bg-white px-3 py-1.5 font-semibold"
                            />
                            <input
                              value={partner.location}
                              onChange={(e) => {
                                const next = [...draftSettings.partners];
                                next[idx] = { ...partner, location: e.target.value };
                                setDraftSettings({ ...draftSettings, partners: next });
                              }}
                              className="w-32 rounded-xl border border-[#38251A]/15 bg-white px-2.5 py-1.5 text-[12px]"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setDraftSettings({
                                  ...draftSettings,
                                  partners: draftSettings.partners.filter(
                                    (p) => p.id !== partner.id
                                  ),
                                })
                              }
                              className="p-2 text-[#63554A] hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <input
                            value={partner.role.fr}
                            onChange={(e) => {
                              const next = [...draftSettings.partners];
                              next[idx] = {
                                ...partner,
                                role: { ...partner.role, fr: e.target.value },
                              };
                              setDraftSettings({ ...draftSettings, partners: next });
                            }}
                            className="w-full rounded-xl border border-[#38251A]/15 bg-white px-3 py-1.5 text-[12.5px]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Real Repository Media Library */}
                <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h2 className="font-display text-[22px] text-[#38251A]">
                        Médiathèque du dépôt ({REPOSITORY_MEDIA_LIBRARY.length} visuels)
                      </h2>
                      <p className="text-[12.5px] text-[#63554A] max-w-2xl">
                        Tous les visuels réels présents dans le dépôt GitHub <span className="font-mono">astrani_ecommerce</span> sont chargés ici (incluant <span className="font-mono">hero-moccasin2.png</span> et <span className="font-mono">logo-footer.png</span>). Les photos uploadées manuellement en production sur le serveur cPanel ne sont pas versionnées dans Git.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          ['all', 'Tout'],
                          ['hero', 'Hero'],
                          ['collection', 'Collections'],
                          ['maison', 'La Marque'],
                          ['marque', 'Identité'],
                          ['studio', 'Studio'],
                        ] as ['all' | MediaAssetItem['group'], string][]
                      ).map(([g, label]) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setMediaGroup(g)}
                          className={`px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer ${
                            mediaGroup === g
                              ? 'bg-[#38251A] text-[#FAF6EE]'
                              : 'bg-[#EFE8DC] text-[#38251A] hover:bg-[#E4D9C7]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {visibleAssets.map((asset) => (
                      <div
                        key={asset.id}
                        className="rounded-2xl bg-[#FAF6EE] overflow-hidden flex flex-col hover:bg-bone/65 transition-colors"
                      >
                        <div className="aspect-[4/3] bg-bone overflow-hidden">
                          <img
                            src={asset.src}
                            alt={asset.label}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full ${
                              asset.group === 'marque'
                                ? 'object-contain p-3 bg-[#32231A]'
                                : 'object-cover'
                            }`}
                          />
                        </div>
                        <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                          <div>
                            <p className="text-[12px] font-semibold text-[#38251A] leading-snug">
                              {asset.label}
                            </p>
                            <p className="text-[10.5px] uppercase tracking-wider text-[#965A2B]">
                              {asset.source === 'repository' ? 'Dépôt GitHub' : 'Visuel studio'}
                            </p>
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                const url = asset.src;
                                const filename =
                                  asset.id === 'favicon-official'
                                    ? 'ASTRANI_favicon.png'
                                    : url.split('/').pop() || 'astrani-media.png';
                                try {
                                  const response = await fetch(url);
                                  if (!response.ok) throw new Error('HTTP ' + response.status);
                                  const blob = await response.blob();
                                  const objectUrl = URL.createObjectURL(blob);
                                  const link = document.createElement('a');
                                  link.href = objectUrl;
                                  link.download = filename;
                                  document.body.appendChild(link);
                                  link.click();
                                  link.remove();
                                  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
                                  notify(`Téléchargement lancé : ${filename}`);
                                } catch {
                                  window.location.href = url;
                                }
                              }}
                              className="inline-flex items-center justify-center gap-1.5 w-full py-1.5 rounded-xl bg-[#38251A] text-[#FAF6EE] text-[11px] font-medium hover:bg-[#965A2B] transition-colors cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              Télécharger
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(asset.src).catch(() => {});
                                notify(`Chemin copié : ${asset.src}`);
                              }}
                              className="inline-flex items-center justify-center gap-1.5 w-full py-1.5 rounded-xl bg-[#EFE8DC] text-[#38251A] text-[11px] font-medium hover:bg-[#38251A] hover:text-[#FAF6EE] transition-colors cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              Copier le chemin
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ORDERS */}
          {section === 'orders' && (
            <div className="space-y-5">
              <h1 className="font-display text-[30px] text-[#38251A]">Commandes & Statuts</h1>
              <div className="bg-cream-soft rounded-3xl border border-transparent overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-[#FAF6EE] text-[11.5px] uppercase tracking-wider text-[#63554A]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Référence</th>
                        <th className="px-4 py-3 font-medium">Client</th>
                        <th className="px-4 py-3 font-medium">Total</th>
                        <th className="px-4 py-3 font-medium">Statut</th>
                        <th className="px-4 py-3 font-medium text-right">Facture</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#38251A]/8">
                      {orders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="px-4 py-3">
                            <p className="font-mono font-semibold text-[#38251A]">{ord.reference}</p>
                            <p className="text-[11px] text-[#63554A]">
                              {new Date(ord.createdAt).toLocaleDateString('fr-FR')}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#38251A]">{ord.customerName}</p>
                            <p className="text-[11.5px] text-[#63554A]">
                              {ord.city} ({ord.countryCode}) · {ord.paymentMethod}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-semibold tabular-nums">
                            {formatPrice(ord.totalEur, currency, locale, settings.currencyRates)}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={ord.status}
                              onChange={(e) => handleOrderStatus(ord, e.target.value as OrderStatus)}
                              className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-2.5 py-1.5 text-[12px] font-medium"
                            >
                              {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                                <option key={st} value={st}>
                                  {ORDER_STATUS_LABELS[st].fr}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onOpenInvoice(ord)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EFE8DC] text-[#38251A] text-[12px] font-medium hover:bg-[#38251A] hover:text-[#FAF6EE] cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              PDF
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* RETURNS */}
          {section === 'returns' && (
            <div className="space-y-5">
              <h1 className="font-display text-[30px] text-[#38251A]">Retours clients</h1>
              {returnsList.length === 0 ? (
                <div className="bg-cream-soft rounded-3xl border border-transparent p-10 text-center text-[#63554A] text-[14px]">
                  Aucune demande de retour pour le moment.
                </div>
              ) : (
                <div className="space-y-4">
                  {returnsList.map((ret) => (
                    <div
                      key={ret.id}
                      className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-mono font-semibold text-[#38251A]">
                            {ret.orderReference}
                          </p>
                          <p className="text-[12.5px] text-[#63554A]">{ret.customerEmail}</p>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[#EFE8DC] text-[12px] font-medium text-[#38251A]">
                          {ret.status}
                        </span>
                      </div>
                      <p className="text-[13.5px] text-[#38251A] bg-[#FAF6EE] rounded-2xl p-4">
                        {ret.reason}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleReturnDecision(ret, 'approved', 'Retour accepté')}
                          className="px-3.5 py-1.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[12px] cursor-pointer"
                        >
                          Approuver
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReturnDecision(ret, 'refunded', 'Remboursement effectué')}
                          className="px-3.5 py-1.5 rounded-full bg-[#965A2B] text-[#FAF6EE] text-[12px] cursor-pointer"
                        >
                          Marquer remboursé
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReturnDecision(ret, 'rejected', 'Conditions non réunies')}
                          className="px-3.5 py-1.5 rounded-full border border-[#38251A]/15 text-[12px] text-[#63554A] cursor-pointer"
                        >
                          Refuser
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MARKETING */}
          {section === 'marketing' && (
            <div className="space-y-6">
              <h1 className="font-display text-[30px] text-[#38251A]">Promotions & Codes promo</h1>

              {/* Flash Promo */}
              <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[21px] text-[#38251A]">Bandeau Flash Promo</h2>
                  <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftSettings.flashPromo.isActive}
                      onChange={(e) =>
                        setDraftSettings({
                          ...draftSettings,
                          flashPromo: { ...draftSettings.flashPromo, isActive: e.target.checked },
                        })
                      }
                      className="accent-[#965A2B]"
                    />
                    Actif
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                  <input
                    value={draftSettings.flashPromo.title.fr}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        flashPromo: {
                          ...draftSettings.flashPromo,
                          title: { ...draftSettings.flashPromo.title, fr: e.target.value },
                        },
                      })
                    }
                    placeholder="Texte bandeau (FR)"
                    className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                  />
                  <input
                    value={draftSettings.flashPromo.promoCode}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        flashPromo: {
                          ...draftSettings.flashPromo,
                          promoCode: e.target.value.toUpperCase(),
                        },
                      })
                    }
                    placeholder="Code associé"
                    className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2 font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveSettings()}
                  className="px-5 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] cursor-pointer"
                >
                  Enregistrer le bandeau
                </button>
              </div>

              {/* Promo Codes */}
              <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4">
                <h2 className="font-display text-[21px] text-[#38251A]">Codes promo</h2>
                <form onSubmit={handleCreatePromo} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-[13px]">
                  <input
                    required
                    placeholder="CODE"
                    value={newPromo.code}
                    onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })}
                    className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2 font-mono"
                  />
                  <select
                    value={newPromo.type}
                    onChange={(e) =>
                      setNewPromo({ ...newPromo, type: e.target.value as 'percentage' | 'fixed' })
                    }
                    className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                  >
                    <option value="percentage">%</option>
                    <option value="fixed">€ fixe</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    placeholder="Valeur"
                    value={newPromo.value}
                    onChange={(e) => setNewPromo({ ...newPromo, value: Number(e.target.value) })}
                    className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Min. panier €"
                    value={newPromo.minCartEur}
                    onChange={(e) =>
                      setNewPromo({ ...newPromo, minCartEur: Number(e.target.value) })
                    }
                    className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-[#38251A] text-[#FAF6EE] px-4 py-2 font-medium hover:bg-[#965A2B] cursor-pointer"
                  >
                    Créer
                  </button>
                </form>

                <div className="divide-y divide-[#38251A]/8 text-[13px]">
                  {promoCodes.map((pc) => (
                    <div key={pc.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono font-semibold text-[#38251A]">
                          {pc.code} — {pc.type === 'percentage' ? `−${pc.value}%` : `−${pc.value} €`}
                        </p>
                        <p className="text-[12px] text-[#63554A]">
                          Min. {pc.minCartEur} € · {pc.description || 'Sans description'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deletePromoCodeInDb(pc.code);
                          await loadAdminData();
                          notify('Code promo supprimé.');
                        }}
                        className="p-2 rounded-full text-[#63554A] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Campaigns */}
              <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4">
                <h2 className="font-display text-[21px] text-[#38251A]">Campagnes affichées (/promotions)</h2>
                <form onSubmit={handleCreateCampaign} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                  <input
                    required
                    placeholder="Titre campagne (FR)"
                    value={newCampaign.titleFr}
                    onChange={(e) => setNewCampaign({ ...newCampaign, titleFr: e.target.value })}
                    className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2"
                  />
                  <input
                    placeholder="Code promo lié (ex. ASTRANI10)"
                    value={newCampaign.promoCode}
                    onChange={(e) => setNewCampaign({ ...newCampaign, promoCode: e.target.value })}
                    className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2 font-mono"
                  />
                  <textarea
                    rows={2}
                    placeholder="Description"
                    value={newCampaign.descFr}
                    onChange={(e) => setNewCampaign({ ...newCampaign, descFr: e.target.value })}
                    className="sm:col-span-2 rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] p-3"
                  />
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
                    <span className="text-[12px] text-[#63554A] mr-1">Visuel :</span>
                    {REPOSITORY_MEDIA_LIBRARY.filter(
                      (m) => m.group === 'hero' || m.group === 'collection'
                    )
                      .slice(0, 6)
                      .map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          title={m.label}
                          onClick={() => setNewCampaign({ ...newCampaign, imageUrl: m.src })}
                          className={`w-11 h-9 rounded-lg overflow-hidden cursor-pointer ${
                            newCampaign.imageUrl === m.src
                              ? 'ring-2 ring-[#965A2B] opacity-100'
                              : 'opacity-65 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={m.src}
                            alt={m.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                  </div>
                  <button
                    type="submit"
                    className="w-fit px-5 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] font-medium hover:bg-[#965A2B] cursor-pointer"
                  >
                    Publier la campagne
                  </button>
                </form>

                <div className="divide-y divide-[#38251A]/8 text-[13px]">
                  {promotions.map((camp) => (
                    <div key={camp.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-11 rounded-xl overflow-hidden bg-bone shrink-0">
                          {camp.imageUrl && (
                            <img
                              src={camp.imageUrl}
                              alt={camp.title.fr}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#38251A] truncate">{camp.title.fr}</p>
                          <p className="text-[12px] text-[#63554A]">
                            {camp.promoCode || 'Sans code'} · {camp.badge.fr}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deletePromotionInDb(camp.id);
                          await loadAdminData();
                          notify('Campagne supprimée.');
                        }}
                        className="p-2 rounded-full text-[#63554A] hover:text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* REVIEWS */}
          {section === 'reviews' && (
            <div className="space-y-5">
              <h1 className="font-display text-[30px] text-[#38251A]">Modération des avis</h1>
              {reviews.length === 0 ? (
                <div className="bg-cream-soft rounded-3xl border border-transparent p-10 text-center text-[#63554A]">
                  Aucun avis soumis pour le moment.
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-cream-soft rounded-2xl border border-transparent p-5 flex flex-wrap items-start justify-between gap-4"
                    >
                      <div className="space-y-1 max-w-xl">
                        <p className="font-semibold text-[14px] text-[#38251A]">
                          {rev.authorName} · {rev.rating}/5{' '}
                          <span className="text-[11px] font-mono text-[#63554A]">({rev.productId})</span>
                        </p>
                        <p className="text-[13.5px] text-[#63554A]">{rev.comment}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await setReviewApprovalInDb(rev.id, !rev.isApproved);
                            setReviews((prev) =>
                              prev.map((r) =>
                                r.id === rev.id ? { ...r, isApproved: !r.isApproved } : r
                              )
                            );
                          }}
                          className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium cursor-pointer ${
                            rev.isApproved
                              ? 'bg-[#EFE8DC] text-[#38251A]'
                              : 'bg-[#38251A] text-[#FAF6EE]'
                          }`}
                        >
                          {rev.isApproved ? 'Masquer' : 'Approuver'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteReviewInDb(rev.id);
                            setReviews((prev) => prev.filter((r) => r.id !== rev.id));
                          }}
                          className="p-2 rounded-full text-[#63554A] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* COMMUNITY */}
          {section === 'community' && (
            <div className="space-y-6">
              <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[22px] text-[#38251A]">
                    Abonnés Newsletter ({subscribers.length})
                  </h2>
                  <button
                    type="button"
                    onClick={handleCopyNewsletterCsv}
                    className="px-4 py-2 rounded-full bg-[#EFE8DC] text-[#38251A] text-[12.5px] font-medium hover:bg-[#38251A] hover:text-[#FAF6EE] cursor-pointer"
                  >
                    Copier CSV
                  </button>
                </div>
                <div className="divide-y divide-[#38251A]/8 text-[13px]">
                  {subscribers.map((s) => (
                    <div key={s.id} className="py-2 flex justify-between">
                      <span>{s.email}</span>
                      <span className="text-[#63554A] uppercase text-[11px]">{s.locale}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4">
                <h2 className="font-display text-[22px] text-[#38251A]">
                  Messages de contact ({messages.length})
                </h2>
                <div className="space-y-3">
                  {messages.map((m) => (
                    <div key={m.id} className="rounded-2xl bg-[#FAF6EE] p-4 space-y-2 text-[13px]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-[#38251A]">
                          {m.name} ({m.email}) — <span className="text-[#965A2B]">{m.subject}</span>
                        </p>
                        <select
                          value={m.status}
                          onChange={async (e) => {
                            const st = e.target.value as ContactMessage['status'];
                            await updateContactStatusInDb(m.id, st);
                            setMessages((prev) =>
                              prev.map((x) => (x.id === m.id ? { ...x, status: st } : x))
                            );
                          }}
                          className="rounded-xl border border-[#38251A]/15 bg-white px-2.5 py-1 text-[11.5px]"
                        >
                          <option value="new">Nouveau</option>
                          <option value="replied">Répondu</option>
                          <option value="archived">Archivé</option>
                        </select>
                      </div>
                      <p className="text-[#63554A]">{m.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* CMS */}
          {section === 'cms' && (
            <div className="space-y-5">
              <h1 className="font-display text-[30px] text-[#38251A]">Pages CMS & Légales</h1>
              {editingPage && (
                <form
                  onSubmit={handleSavePage}
                  className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4"
                >
                  <input
                    value={editingPage.title.fr}
                    onChange={(e) =>
                      setEditingPage({
                        ...editingPage,
                        title: { ...editingPage.title, fr: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5 font-semibold"
                  />
                  {editingPage.sections.map((sec, idx) => (
                    <div key={idx} className="space-y-2 p-3 rounded-2xl bg-[#FAF6EE]">
                      <input
                        value={sec.heading.fr}
                        onChange={(e) => {
                          const nextSecs = [...editingPage.sections];
                          nextSecs[idx] = {
                            ...sec,
                            heading: { ...sec.heading, fr: e.target.value },
                          };
                          setEditingPage({ ...editingPage, sections: nextSecs });
                        }}
                        className="w-full rounded-xl border border-[#38251A]/15 bg-white px-3 py-1.5 text-[13px] font-medium"
                      />
                      <textarea
                        rows={3}
                        value={sec.body.fr}
                        onChange={(e) => {
                          const nextSecs = [...editingPage.sections];
                          nextSecs[idx] = {
                            ...sec,
                            body: { ...sec.body, fr: e.target.value },
                          };
                          setEditingPage({ ...editingPage, sections: nextSecs });
                        }}
                        className="w-full rounded-xl border border-[#38251A]/15 bg-white p-3 text-[13px]"
                      />
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] cursor-pointer"
                    >
                      Enregistrer
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPage(null)}
                      className="px-5 py-2 rounded-full border border-[#38251A]/15 text-[13px] cursor-pointer"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pages.map((pg) => (
                  <div
                    key={pg.id}
                    className="bg-cream-soft rounded-2xl border border-transparent p-5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-[#38251A]">{pg.title.fr}</p>
                      <p className="text-[12px] font-mono text-[#63554A]">/{pg.slug}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingPage(pg)}
                        className="px-3 py-1.5 rounded-full bg-[#EFE8DC] text-[12px] font-medium cursor-pointer"
                      >
                        Éditer
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCmsPageInDb(pg.id);
                          await loadAdminData();
                        }}
                        className="p-1.5 rounded-full text-[#63554A] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {section === 'settings' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h1 className="font-display text-[30px] text-[#38251A]">Paramètres du site</h1>
                <button
                  type="button"
                  onClick={() => handleSaveSettings()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Tout enregistrer</span>
                </button>
              </div>

              <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4">
                <h2 className="font-display text-[20px] text-[#38251A] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#965A2B]" />
                  WhatsApp & Conciergerie
                </h2>
                <input
                  value={draftSettings.whatsappNumber}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, whatsappNumber: e.target.value })
                  }
                  placeholder="+2250778098710"
                  className="w-full max-w-sm rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5 text-[13px] font-mono"
                />
                <textarea
                  rows={3}
                  value={draftSettings.whatsappTemplate}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, whatsappTemplate: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] p-3 text-[13px]"
                />
                <p className="text-[11.5px] text-[#63554A]">
                  Variables disponibles : {'{product}'}, {'{reference}'}, {'{size}'}, {'{color}'}, {'{price}'}, {'{url}'}.
                </p>
              </div>

              <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4">
                <h2 className="font-display text-[20px] text-[#38251A]">Taux de change (référence 1 EUR)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
                  {(['XOF', 'USD', 'GBP'] as Currency[]).map((cur) => (
                    <label key={cur} className="flex flex-col gap-2">
                      <span className="font-medium text-[#38251A]">{cur}</span>
                      <input
                        type="number"
                        step="0.001"
                        value={draftSettings.currencyRates[cur]}
                        onChange={(e) =>
                          setDraftSettings({
                            ...draftSettings,
                            currencyRates: {
                              ...draftSettings.currencyRates,
                              [cur]: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3 py-2 font-mono"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="font-semibold text-[#38251A]">Mode maintenance</p>
                    <p className="text-[12.5px] text-[#63554A]">
                      Affiche un écran d’attente aux visiteurs (les admins gardent l’accès complet).
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={draftSettings.maintenanceMode}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, maintenanceMode: e.target.checked })
                    }
                    className="w-5 h-5 accent-[#965A2B]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* INTERNATIONAL: PAYMENTS, LOGISTICS, COMPLIANCE & STRATEGY */}
          {section === 'international' && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'payments', label: 'Paiements CI / UE' },
                  { id: 'logistics', label: 'Logistique & Hubs' },
                  { id: 'compliance', label: 'Conformité & RGPD' },
                  { id: 'strategy', label: 'Stratégie FR / UE' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setIntlTab(t.id as typeof intlTab)}
                    className={`px-4 py-2 rounded-full text-[13px] font-medium cursor-pointer ${
                      intlTab === t.id
                        ? 'bg-[#38251A] text-[#FAF6EE]'
                        : 'bg-white border border-[#38251A]/10 text-[#63554A]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {intlTab === 'payments' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-3 text-[13px]">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] uppercase tracking-[0.16em] text-[#965A2B] font-semibold">
                            Passerelle principale · CI &amp; International
                          </p>
                          <h3 className="font-display text-[24px] text-[#38251A]">CinetPay</h3>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                            gatewayStatus?.cinetpayConfigured
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-[#EFE8DC] text-[#965A2B]'
                          }`}
                        >
                          {gatewayStatus?.cinetpayConfigured
                            ? gatewayStatus.cinetpayMode === 'live'
                              ? 'Connecté · Live'
                              : 'Connecté · Test'
                            : 'Clés requises'}
                        </span>
                      </div>
                      <p className="text-[#63554A]">
                        Mobile Money (Wave, Orange Money, MTN MoMo, Moov Money) &amp; cartes bancaires internationales (Visa, Mastercard, 3D Secure).
                      </p>
                      <div className="rounded-2xl bg-[#FAF6EE] p-3.5 space-y-1 text-[12px] text-[#38251A]">
                        <p className="font-mono">CINETPAY_API_KEY</p>
                        <p className="font-mono">CINETPAY_API_PASSWORD</p>
                        <p className="font-mono">CINETPAY_WEBHOOK_SECRET</p>
                        <p className="text-[#63554A] pt-1">
                          Webhook : <span className="font-mono">/api/payments/cinetpay/notify</span>
                        </p>
                      </div>
                    </div>

                    <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-3 text-[13px] opacity-80">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] uppercase tracking-[0.16em] text-[#965A2B] font-semibold">
                            Optionnel · Entité hors Côte d’Ivoire uniquement
                          </p>
                          <h3 className="font-display text-[24px] text-[#38251A]">Stripe</h3>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                            gatewayStatus?.stripeConfigured
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-[#EFE8DC] text-[#63554A]'
                          }`}
                        >
                          {gatewayStatus?.stripeConfigured
                            ? gatewayStatus.stripeMode === 'live'
                              ? 'Connecté · Live'
                              : 'Connecté · Test'
                            : 'Désactivé'}
                        </span>
                      </div>
                      <p className="text-[#63554A]">
                        Désactivé au profit de CinetPay pour une société immatriculée en Côte d’Ivoire. Peut être réactivé ultérieurement si une filiale européenne ou américaine est créée.
                      </p>
                      <div className="rounded-2xl bg-[#FAF6EE] p-3.5 space-y-1 text-[12px] text-[#38251A]">
                        <p className="font-mono">STRIPE_SECRET_KEY</p>
                        <p className="font-mono">STRIPE_WEBHOOK_SECRET</p>
                        <p className="text-[#63554A] pt-1">
                          Webhook : <span className="font-mono">/api/payments/stripe/webhook</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-[12px] text-[#63554A]">
                    Pour des raisons de sécurité, les clés secrètes Stripe et CinetPay sont stockées uniquement côté serveur dans vos variables d’environnement (panneau Secrets).
                  </p>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {PAYMENT_PROVIDERS.map((pv) => (
                      <div
                        key={pv.id}
                        className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-2.5 text-[13px]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-[22px] text-[#38251A]">{pv.name}</h3>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EFE8DC] text-[11px] font-semibold uppercase text-[#965A2B]">
                            {pv.eligibilityStatus}
                          </span>
                        </div>
                        <p className="text-[#38251A] font-medium">{pv.ciEligibility.fr}</p>
                        <p className="text-[#63554A]">Moyens : {pv.acceptedMethods}</p>
                        <p className="text-[#63554A]">Frais : {pv.feesSummary.fr}</p>
                        <p className="text-[#63554A]">Reversement : {pv.payoutDelay.fr}</p>
                        <p className="text-[12px] text-[#965A2B] pt-1">{pv.note.fr}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {intlTab === 'logistics' && (
                <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-5">
                  <h2 className="font-display text-[22px] text-[#38251A]">Mode d’expédition actif</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(['abidjan', 'europe_hub', 'hybrid'] as WarehouseMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          const next = { ...draftSettings, warehouseMode: mode };
                          setDraftSettings(next);
                          handleSaveSettings(next);
                        }}
                        className={`p-4 rounded-2xl border text-left space-y-1 cursor-pointer ${
                          draftSettings.warehouseMode === mode
                            ? 'border-[#38251A] bg-[#EFE8DC]'
                            : 'border-[#38251A]/10 bg-[#FAF6EE]'
                        }`}
                      >
                        <p className="font-semibold text-[13.5px] text-[#38251A]">
                          {WAREHOUSE_LABELS[mode].badge.fr}
                        </p>
                        <p className="text-[12px] text-[#63554A]">
                          {WAREHOUSE_LABELS[mode].subtitle.fr}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {intlTab === 'compliance' && (
                <div className="space-y-3">
                  {draftSettings.complianceItems.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-start gap-3 bg-cream-soft rounded-2xl border border-transparent p-5 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => {
                          const nextItems = draftSettings.complianceItems.map((c) =>
                            c.id === item.id ? { ...c, checked: e.target.checked } : c
                          );
                          const next = { ...draftSettings, complianceItems: nextItems };
                          setDraftSettings(next);
                          handleSaveSettings(next);
                        }}
                        className="mt-1 w-4 h-4 accent-[#965A2B]"
                      />
                      <div className="space-y-1 text-[13px]">
                        <p className="font-semibold text-[#38251A]">
                          {item.title.fr}{' '}
                          <span className="text-[11px] uppercase tracking-wider text-[#965A2B]">
                            ({item.requiresValidation})
                          </span>
                        </p>
                        <p className="text-[#63554A]">{item.requirement.fr}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}

              {intlTab === 'strategy' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {BUYER_PERSONAS.map((persona) => (
                      <div
                        key={persona.id}
                        className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-2 text-[13px]"
                      >
                        <p className="font-display text-[21px] text-[#38251A]">{persona.name}</p>
                        <p className="text-[#965A2B] font-medium">{persona.archetype.fr}</p>
                        <p className="text-[#63554A]">{persona.location.fr} · {persona.avgOrderEur}</p>
                        <p className="text-[#38251A]">{persona.triggers.fr}</p>
                      </div>
                    ))}
                  </div>
                  <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-3 text-[13px]">
                    <h3 className="font-display text-[21px] text-[#38251A]">Benchmark concurrentiel</h3>
                    {COMPETITIVE_BENCHMARK.map((b, i) => (
                      <div key={i} className="border-t border-[#38251A]/8 pt-3">
                        <p className="font-semibold text-[#38251A]">
                          {b.segment.fr} <span className="font-mono text-[#965A2B]">({b.priceRange})</span>
                        </p>
                        <p className="text-[#63554A]">{b.examples} — {b.strength.fr}</p>
                      </div>
                    ))}
                  </div>
                  <div className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-3 text-[13px]">
                    <h3 className="font-display text-[21px] text-[#38251A]">Mots-clés SEO prioritaires</h3>
                    {SEO_KEYWORDS.map((kw, i) => (
                      <div key={i}>
                        <p className="font-semibold text-[#965A2B]">{kw.group.fr}</p>
                        <p className="text-[#63554A]">{kw.terms}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
