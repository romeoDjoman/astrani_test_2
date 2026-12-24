import { useEffect, useState } from 'react';
import {
  Check,
  Heart,
  MessageCircle,
  Ruler,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import {
  Currency,
  Locale,
  Product,
  ProductReview,
  SiteSettings,
  WarehouseMode,
} from '../types/astrani';
import {
  buildWhatsAppUrl,
  formatPrice,
  formatWhatsAppMessage,
  getEffectivePriceEur,
} from '../utils/format';
import {
  fetchApprovedReviewsForProduct,
  submitReviewInDb,
} from '../lib/firestoreService';
import { useAuth } from '../context/AuthContext';
import { AtelierPlate } from './AtelierPlate';

interface ProductDetailModalProps {
  product: Product | null;
  locale: Locale;
  currency: Currency;
  warehouseMode: WarehouseMode;
  settings: SiteSettings;
  onClose: () => void;
  onAddToCart: (product: Product, colorwayId: string, size: string) => void;
}

export function ProductDetailModal({
  product,
  locale,
  currency,
  warehouseMode,
  settings,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const { user, favorites, toggleFavorite, signIn } = useAuth();
  const [colorwayId, setColorwayId] = useState('');
  const [size, setSize] = useState('');
  const [viewMode, setViewMode] = useState<'packshot' | 'lifestyle'>('packshot');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [added, setAdded] = useState(false);

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  useEffect(() => {
    if (!product) return;
    setColorwayId(product.colorways[0]?.id || '');
    setSize(product.sizes[Math.floor(product.sizes.length / 2)] || product.sizes[0] || '');
    setViewMode('packshot');
    setShowSizeGuide(false);
    setAdded(false);
    setReviewSubmitted(false);
    setReviewComment('');
    if (user?.displayName) setReviewAuthor(user.displayName);

    setLoadingReviews(true);
    fetchApprovedReviewsForProduct(product.id)
      .then((list) => setReviews(list))
      .catch(() => setReviews([]))
      .finally(() => setLoadingReviews(false));
  }, [product, user]);

  if (!product) return null;

  const activeColor =
    product.colorways.find((c) => c.id === colorwayId) || product.colorways[0];
  const effectivePrice = getEffectivePriceEur(product);
  const hasSale = effectivePrice < product.priceEur;
  const isFav = favorites.includes(product.id);
  const packshotSrc = activeColor?.image || product.image;
  const shownImage =
    viewMode === 'lifestyle' && product.lifestyleImage ? product.lifestyleImage : packshotSrc;

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : null;

  const sizeGuide =
    settings.sizeGuides.find((sg) => sg.category === product.category) ||
    settings.sizeGuides[0];

  const handleAdd = () => {
    onAddToCart(product, activeColor?.id || '', size);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const whatsappMessage = formatWhatsAppMessage(settings.whatsappTemplate, {
    product: product.name[locale],
    reference: product.sku,
    size: size || '—',
    color: activeColor?.name[locale] || '—',
    price: formatPrice(effectivePrice, currency, locale, settings.currencyRates),
  });

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signIn();
      return;
    }
    if (!reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      await submitReviewInDb({
        productId: product.id,
        userId: user.uid,
        authorName: reviewAuthor.trim() || user.displayName || 'Client Astrani',
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviewSubmitted(true);
      setReviewComment('');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#241913]/55 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name[locale]}
    >
      <div
        className="animate-modal-in relative w-full max-w-[1080px] max-h-[92vh] overflow-y-auto bg-[#FCF9F4] rounded-3xl border border-[#38251A]/10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={locale === 'fr' ? 'Fermer' : 'Close'}
          className="sticky top-4 float-right mr-4 z-10 w-10 h-10 rounded-full bg-white/90 backdrop-blur border border-[#38251A]/10 flex items-center justify-center text-[#38251A] hover:bg-[#38251A] hover:text-[#FAF6EE] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Media Column */}
          <div className="lg:col-span-6 p-5 sm:p-8 flex flex-col gap-4 bg-[#FAF6EE] rounded-t-3xl lg:rounded-l-3xl lg:rounded-tr-none">
            <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-[#EFE8DC]">
              {shownImage ? (
                <img
                  src={shownImage}
                  alt={product.name[locale]}
                  className="w-full h-full object-cover"
                  style={{ objectPosition: product.imagePosition || 'center' }}
                />
              ) : product.atelierSilhouette ? (
                <AtelierPlate
                  silhouette={product.atelierSilhouette}
                  colorHex={activeColor?.hex || '#38251A'}
                  sku={product.sku}
                  label={product.collection}
                />
              ) : null}

              {hasSale && (
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#965A2B] text-[#FAF6EE] text-[11px] font-semibold tracking-wider uppercase">
                  −{Math.round((1 - effectivePrice / product.priceEur) * 100)}%
                </span>
              )}

              <button
                type="button"
                onClick={() => toggleFavorite(product.id)}
                aria-label={locale === 'fr' ? 'Favoris' : 'Wishlist'}
                className={`absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                  isFav
                    ? 'bg-[#965A2B] text-white border-[#965A2B]'
                    : 'bg-white/90 text-[#38251A] border-[#38251A]/10 hover:bg-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
              </button>
            </div>

            {product.lifestyleImage && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode('packshot')}
                  className={`flex-1 py-2 rounded-full text-[12.5px] font-medium transition-colors cursor-pointer ${
                    viewMode === 'packshot'
                      ? 'bg-[#38251A] text-[#FAF6EE]'
                      : 'bg-white border border-[#38251A]/10 text-[#63554A] hover:text-[#38251A]'
                  }`}
                >
                  {locale === 'fr' ? 'Studio' : 'Studio'}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('lifestyle')}
                  className={`flex-1 py-2 rounded-full text-[12.5px] font-medium transition-colors cursor-pointer ${
                    viewMode === 'lifestyle'
                      ? 'bg-[#38251A] text-[#FAF6EE]'
                      : 'bg-white border border-[#38251A]/10 text-[#63554A] hover:text-[#38251A]'
                  }`}
                >
                  {locale === 'fr' ? 'Porté / Ambiance' : 'Editorial / Worn'}
                </button>
              </div>
            )}
          </div>

          {/* Info Column */}
          <div className="lg:col-span-6 p-6 sm:p-9 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.16em] text-[#965A2B] font-semibold">
                <span>{product.collection}</span>
                <span className="font-mono text-[#63554A]">{product.sku}</span>
              </div>
              <h2 className="font-display text-[30px] sm:text-[34px] leading-tight text-[#38251A]">
                {product.name[locale]}
              </h2>
              <p className="text-[14.5px] text-[#63554A]">{product.subtitle[locale]}</p>
              <div className="flex items-center gap-3 pt-1">
                <span className="text-[22px] font-semibold text-[#38251A] tabular-nums">
                  {formatPrice(effectivePrice, currency, locale, settings.currencyRates)}
                </span>
                {hasSale && (
                  <span className="text-[15px] text-[#63554A] line-through tabular-nums">
                    {formatPrice(product.priceEur, currency, locale, settings.currencyRates)}
                  </span>
                )}
                {avgRating !== null && (
                  <span className="ml-auto inline-flex items-center gap-1 text-[13px] font-medium text-[#38251A]">
                    <Star className="w-4 h-4 fill-[#D9B24C] text-[#D9B24C]" />
                    {avgRating.toFixed(1)} ({reviews.length})
                  </span>
                )}
              </div>
            </div>

            <p className="text-[14px] leading-relaxed text-[#63554A]">
              {product.description[locale]}
            </p>

            {/* Colorway selector */}
            <div className="space-y-2.5">
              <p className="text-[12.5px] font-medium text-[#38251A]">
                {locale === 'fr' ? 'Teinte :' : 'Colorway:'}{' '}
                <span className="text-[#63554A] font-normal">
                  {activeColor?.name[locale]}
                </span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.colorways.map((cw) => {
                  const selected = cw.id === activeColor?.id;
                  return (
                    <button
                      key={cw.id}
                      type="button"
                      onClick={() => {
                        setColorwayId(cw.id);
                        setViewMode('packshot');
                      }}
                      title={cw.name[locale]}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[12px] border transition-all cursor-pointer ${
                        selected
                          ? 'border-[#38251A] bg-[#EFE8DC] text-[#38251A] font-medium'
                          : 'border-[#38251A]/12 bg-white text-[#63554A] hover:border-[#38251A]/35'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: cw.hex }}
                      />
                      <span>{cw.name[locale]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[12.5px] font-medium text-[#38251A]">
                  {locale === 'fr' ? 'Pointure / Taille' : 'Size'}
                </p>
                {sizeGuide && (
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide((v) => !v)}
                    className="inline-flex items-center gap-1 text-[12px] text-[#965A2B] hover:underline cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>{locale === 'fr' ? 'Guide des tailles' : 'Size guide'}</span>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={`min-w-[46px] px-3 py-2 rounded-xl text-[13px] font-medium border transition-colors cursor-pointer ${
                      size === s
                        ? 'bg-[#38251A] text-[#FAF6EE] border-[#38251A]'
                        : 'bg-white text-[#38251A] border-[#38251A]/12 hover:border-[#965A2B]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {showSizeGuide && sizeGuide && (
                <div className="rounded-2xl bg-cream border border-transparent p-4 space-y-2.5 text-[12px]">
                  <p className="font-semibold text-[#38251A]">{sizeGuide.title[locale]}</p>
                  <p className="text-[#63554A]">{sizeGuide.note[locale]}</p>
                  <div className="grid grid-cols-4 gap-1 font-mono text-[11px] pt-1">
                    <span className="font-semibold text-[#965A2B]">EU</span>
                    <span className="font-semibold text-[#965A2B]">UK</span>
                    <span className="font-semibold text-[#965A2B]">US</span>
                    <span className="font-semibold text-[#965A2B]">CM</span>
                    {sizeGuide.rows.slice(0, 8).map((row) => (
                      <div key={row.eu} className="contents">
                        <span className="py-0.5 text-[#38251A]">{row.eu}</span>
                        <span className="py-0.5 text-[#63554A]">{row.uk}</span>
                        <span className="py-0.5 text-[#63554A]">{row.us}</span>
                        <span className="py-0.5 text-[#63554A]">{row.cm}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={handleAdd}
                disabled={product.stock <= 0}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[14px] font-medium hover:bg-[#965A2B] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {added ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                <span>
                  {product.stock <= 0
                    ? locale === 'fr'
                      ? 'Épuisé'
                      : 'Sold out'
                    : added
                    ? locale === 'fr'
                      ? 'Ajouté au panier'
                      : 'Added to bag'
                    : locale === 'fr'
                    ? 'Ajouter au panier'
                    : 'Add to bag'}
                </span>
              </button>
              <a
                href={buildWhatsAppUrl(whatsappMessage, settings.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full border border-[#38251A]/20 bg-white text-[#38251A] text-[13.5px] font-medium hover:bg-[#EFE8DC] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#965A2B]" />
                <span>WhatsApp</span>
              </a>
            </div>

            {/* Specs & Perks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#38251A]/8 text-[12.5px]">
              <div className="p-3.5 rounded-2xl bg-cream-soft border border-transparent">
                <p className="text-[#965A2B] font-medium text-[11px] uppercase tracking-wider">
                  {locale === 'fr' ? 'Matière' : 'Material'}
                </p>
                <p className="text-[#38251A] mt-0.5">{product.material[locale]}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-cream-soft border border-transparent">
                <p className="text-[#965A2B] font-medium text-[11px] uppercase tracking-wider">
                  {locale === 'fr' ? 'Montage' : 'Construction'}
                </p>
                <p className="text-[#38251A] mt-0.5">{product.construction[locale]}</p>
              </div>
            </div>

            {product.perks && product.perks.length > 0 && (
              <ul className="space-y-1.5 text-[13px] text-[#63554A]">
                {product.perks.map((perk, idx) => (
                  <li key={idx} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#965A2B] shrink-0" />
                    <span>{perk[locale]}</span>
                  </li>
                ))}
              </ul>
            )}

            <p className="text-[12px] text-[#63554A] pt-1">
              {warehouseMode === 'abidjan'
                ? locale === 'fr'
                  ? 'Expédition depuis notre atelier d’Abidjan (4–6 jours ouvrés vers la France).'
                  : 'Dispatched from our Abidjan atelier (4–6 business days to France).'
                : locale === 'fr'
                ? 'Expédition prioritaire depuis notre hub européen (48–72 h vers la France).'
                : 'Priority dispatch from our European hub (2–3 business days to France).'}
            </p>
          </div>
        </div>

        {/* Moderated Product Reviews */}
        <div className="border-t border-[#38251A]/10 bg-white/70 p-6 sm:p-9 space-y-6 rounded-b-3xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-[24px] text-[#38251A]">
              {locale === 'fr' ? 'Avis clients vérifiés' : 'Verified client reviews'}
            </h3>
            {avgRating !== null && (
              <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#38251A]">
                <Star className="w-4 h-4 fill-[#D9B24C] text-[#D9B24C]" />
                {avgRating.toFixed(1)} / 5 ({reviews.length})
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              {loadingReviews ? (
                <p className="text-[13.5px] text-[#63554A]">
                  {locale === 'fr' ? 'Chargement des avis…' : 'Loading reviews…'}
                </p>
              ) : reviews.length === 0 ? (
                <p className="text-[13.5px] text-[#63554A]">
                  {locale === 'fr'
                    ? 'Aucun avis publié pour le moment. Soyez le premier à partager votre ressenti.'
                    : 'No published reviews yet. Be the first to share your thoughts.'}
                </p>
              ) : (
                reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-2xl bg-cream-soft border border-transparent p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[13.5px] text-[#38251A]">
                        {rev.authorName}
                      </span>
                      <span className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < rev.rating
                                ? 'fill-[#D9B24C] text-[#D9B24C]'
                                : 'text-[#38251A]/20'
                            }`}
                          />
                        ))}
                      </span>
                    </div>
                    <p className="text-[13.5px] text-[#63554A] leading-relaxed">
                      {rev.comment}
                    </p>
                    <p className="text-[11px] text-[#63554A]/70">
                      {new Date(rev.createdAt).toLocaleDateString(
                        locale === 'fr' ? 'fr-FR' : 'en-GB'
                      )}
                    </p>
                  </article>
                ))
              )}
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="lg:col-span-5 rounded-2xl bg-cream border border-transparent p-5 space-y-3.5 h-fit"
            >
              <p className="text-[13px] font-semibold text-[#38251A]">
                {locale === 'fr' ? 'Laisser un avis' : 'Write a review'}
              </p>
              {reviewSubmitted ? (
                <p className="text-[13px] text-[#965A2B]">
                  {locale === 'fr'
                    ? 'Merci ! Votre avis a été transmis et sera publié après modération.'
                    : 'Thank you! Your review has been submitted for moderation.'}
                </p>
              ) : (
                <>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-0.5 cursor-pointer"
                        aria-label={`${star} / 5`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= reviewRating
                              ? 'fill-[#D9B24C] text-[#D9B24C]'
                              : 'text-[#38251A]/25'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={reviewAuthor}
                    onChange={(e) => setReviewAuthor(e.target.value)}
                    placeholder={locale === 'fr' ? 'Votre nom' : 'Your name'}
                    className="w-full rounded-xl border border-[#38251A]/15 bg-white px-3 py-2 text-[13px]"
                  />
                  <textarea
                    required
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder={
                      locale === 'fr'
                        ? 'Votre impression sur le chaussant, le cuir, les finitions…'
                        : 'Share your experience on fit, leather, and finishing…'
                    }
                    className="w-full rounded-xl border border-[#38251A]/15 bg-white p-3 text-[13px]"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full py-2.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] transition-colors cursor-pointer"
                  >
                    {user
                      ? submittingReview
                        ? locale === 'fr'
                          ? 'Envoi…'
                          : 'Submitting…'
                        : locale === 'fr'
                        ? 'Publier (après modération)'
                        : 'Submit review'
                      : locale === 'fr'
                      ? 'Se connecter avec Google pour publier'
                      : 'Sign in with Google to submit'}
                  </button>
                </>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
