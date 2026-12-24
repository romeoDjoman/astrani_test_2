import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CmsPage,
  ContactMessage,
  NewsletterSubscriber,
  OrderRecord,
  OrderReturn,
  OrderStatus,
  Product,
  ProductReview,
  PromoCode,
  PromotionCampaign,
  SiteSettings,
  UserProfile,
} from '../types/astrani';
import { db, handleFirestoreError, OperationType } from './firebase';
import { safeId, slugify } from '../utils/format';
import {
  DEFAULT_SITE_SETTINGS,
  ENRICHED_INITIAL_PRODUCTS,
  INITIAL_CMS_PAGES,
  INITIAL_PROMO_CODES,
  INITIAL_PROMOTIONS,
} from '../data/defaults';

function toIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

/* ---------- PRODUCTS ---------- */
export async function fetchProductsFromDb(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<Product, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function upsertProductInDb(product: Product): Promise<void> {
  const id = safeId(product.id || slugify(product.name.fr));
  const payload = stripUndefined({
    sku: product.sku.toUpperCase().slice(0, 64),
    slug: (product.slug || slugify(product.name.fr)).slice(0, 128),
    collection: product.collection.slice(0, 80),
    gender: product.gender,
    category: product.category,
    subCategory: product.subCategory?.slice(0, 80),
    name: { fr: product.name.fr.slice(0, 140), en: product.name.en.slice(0, 140) },
    subtitle: { fr: product.subtitle.fr.slice(0, 200), en: product.subtitle.en.slice(0, 200) },
    description: { fr: product.description.fr.slice(0, 1200), en: product.description.en.slice(0, 1200) },
    material: { fr: product.material.fr.slice(0, 200), en: product.material.en.slice(0, 200) },
    construction: { fr: product.construction.fr.slice(0, 200), en: product.construction.en.slice(0, 200) },
    originNote: { fr: product.originNote.fr.slice(0, 200), en: product.originNote.en.slice(0, 200) },
    priceEur: Math.max(1, Number(product.priceEur) || 1),
    salePriceEur:
      product.salePriceEur && product.salePriceEur > 0 ? Number(product.salePriceEur) : null,
    stock: Math.max(0, Number(product.stock) || 0),
    weightGrams: Number(product.weightGrams) || 750,
    hsCode: (product.hsCode || '6403.59').slice(0, 24),
    image: product.image ? product.image.slice(0, 500) : null,
    imagePosition: product.imagePosition ? product.imagePosition.slice(0, 40) : null,
    lifestyleImage: product.lifestyleImage ? product.lifestyleImage.slice(0, 500) : null,
    featured: Boolean(product.featured),
    tag: product.tag ? { fr: product.tag.fr.slice(0, 80), en: product.tag.en.slice(0, 80) } : undefined,
    atelierSilhouette: product.atelierSilhouette,
    colorways: product.colorways.slice(0, 12),
    sizes: product.sizes.slice(0, 20),
    perks: product.perks?.slice(0, 10),
    whatsappLink: product.whatsappLink ? product.whatsappLink.slice(0, 500) : null,
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'products', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${id}`);
  }
}

export async function deleteProductInDb(productId: string): Promise<void> {
  const id = safeId(productId);
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
  }
}

/* ---------- SITE SETTINGS ---------- */
export async function fetchSiteSettingsFromDb(): Promise<SiteSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'global'));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<SiteSettings>;
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...data,
      flashPromo: data.flashPromo || DEFAULT_SITE_SETTINGS.flashPromo,
      currencyRates: data.currencyRates || DEFAULT_SITE_SETTINGS.currencyRates,
      shippingZones: data.shippingZones || DEFAULT_SITE_SETTINGS.shippingZones,
      complianceItems: data.complianceItems || DEFAULT_SITE_SETTINGS.complianceItems,
      sizeGuides: data.sizeGuides || DEFAULT_SITE_SETTINGS.sizeGuides,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'siteSettings/global');
  }
}

export async function saveSiteSettingsToDb(settings: SiteSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'siteSettings', 'global'), {
      heroSlides: settings.heroSlides.slice(0, 8),
      marqueeItems: settings.marqueeItems.slice(0, 15),
      flashPromo: settings.flashPromo,
      reassuranceItems: settings.reassuranceItems.slice(0, 8),
      partners: settings.partners.slice(0, 20),
      whatsappNumber: settings.whatsappNumber.slice(0, 40),
      whatsappTemplate: settings.whatsappTemplate.slice(0, 800),
      contactSubjects: settings.contactSubjects.slice(0, 20),
      maintenanceMode: Boolean(settings.maintenanceMode),
      maintenanceMessage: settings.maintenanceMessage,
      warehouseMode: settings.warehouseMode,
      shippingZones: settings.shippingZones.slice(0, 20),
      complianceItems: settings.complianceItems.slice(0, 40),
      currencyRates: settings.currencyRates,
      sizeGuides: settings.sizeGuides.slice(0, 10),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteSettings/global');
  }
}

/* ---------- PROMO CODES & PROMOTIONS ---------- */
export async function validatePromoCodeInDb(codeRaw: string): Promise<PromoCode | null> {
  const code = codeRaw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!code || code.length < 2) return null;
  try {
    const snap = await getDoc(doc(db, 'promoCodes', code));
    if (!snap.exists()) return null;
    return { ...(snap.data() as Omit<PromoCode, 'id'>), id: snap.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `promoCodes/${code}`);
  }
}

export async function fetchAllPromoCodesFromDb(): Promise<PromoCode[]> {
  try {
    const snap = await getDocs(query(collection(db, 'promoCodes'), limit(50)));
    return snap.docs.map((d) => ({ ...(d.data() as Omit<PromoCode, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'promoCodes');
  }
}

export async function savePromoCodeToDb(promo: PromoCode): Promise<void> {
  const code = promo.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40);
  try {
    await setDoc(doc(db, 'promoCodes', code), {
      code,
      description: (promo.description || '').slice(0, 240),
      type: promo.type,
      value: Math.max(0.01, Number(promo.value) || 1),
      minCartEur: Math.max(0, Number(promo.minCartEur) || 0),
      expiryDate: promo.expiryDate ? promo.expiryDate.slice(0, 40) : null,
      isActive: Boolean(promo.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `promoCodes/${code}`);
  }
}

export async function deletePromoCodeInDb(code: string): Promise<void> {
  const id = safeId(code.toUpperCase());
  try {
    await deleteDoc(doc(db, 'promoCodes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `promoCodes/${id}`);
  }
}

export async function fetchPromotionsFromDb(): Promise<PromotionCampaign[]> {
  try {
    const snap = await getDocs(query(collection(db, 'promotions'), limit(30)));
    return snap.docs.map((d) => ({ ...(d.data() as Omit<PromotionCampaign, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'promotions');
  }
}

export async function savePromotionToDb(promo: PromotionCampaign): Promise<void> {
  const id = safeId(promo.id || slugify(promo.slug || promo.title.fr));
  try {
    await setDoc(doc(db, 'promotions', id), {
      slug: (promo.slug || id).slice(0, 100),
      title: { fr: promo.title.fr.slice(0, 160), en: promo.title.en.slice(0, 160) },
      description: { fr: promo.description.fr.slice(0, 1500), en: promo.description.en.slice(0, 1500) },
      badge: { fr: promo.badge.fr.slice(0, 80), en: promo.badge.en.slice(0, 80) },
      promoCode: promo.promoCode ? promo.promoCode.slice(0, 40) : null,
      imageUrl: promo.imageUrl ? promo.imageUrl.slice(0, 500) : null,
      startDate: promo.startDate ? promo.startDate.slice(0, 40) : null,
      endDate: promo.endDate ? promo.endDate.slice(0, 40) : null,
      isActive: Boolean(promo.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `promotions/${id}`);
  }
}

export async function deletePromotionInDb(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'promotions', safeId(id)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `promotions/${id}`);
  }
}

/* ---------- USER PROFILE & FAVORITES ---------- */
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', safeId(uid)));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: d.uid,
      email: d.email,
      firstname: d.firstname || '',
      lastname: d.lastname || '',
      phone: d.phone || '',
      addresses: Array.isArray(d.addresses) ? d.addresses : [],
      createdAt: toIso(d.createdAt),
      updatedAt: toIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function createOrUpdateUserProfile(
  profile: UserProfile,
  isNew: boolean
): Promise<void> {
  const uid = safeId(profile.uid);
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid), {
        uid,
        email: profile.email.slice(0, 160),
        firstname: profile.firstname.slice(0, 80),
        lastname: profile.lastname.slice(0, 80),
        phone: (profile.phone || '').slice(0, 40),
        addresses: (profile.addresses || []).slice(0, 10),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid), {
        firstname: profile.firstname.slice(0, 80),
        lastname: profile.lastname.slice(0, 80),
        phone: (profile.phone || '').slice(0, 40),
        addresses: (profile.addresses || []).slice(0, 10),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function fetchFavoritesFromDb(uid: string): Promise<string[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', safeId(uid), 'favorites'), limit(60)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/favorites`);
  }
}

export async function toggleFavoriteInDb(
  uid: string,
  productId: string,
  shouldAdd: boolean
): Promise<void> {
  const path = `users/${safeId(uid)}/favorites/${safeId(productId)}`;
  try {
    if (shouldAdd) {
      await setDoc(doc(db, path), {
        userId: safeId(uid),
        productId: safeId(productId),
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, path));
    }
  } catch (error) {
    handleFirestoreError(error, shouldAdd ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

/* ---------- ORDERS ---------- */
export async function fetchOrdersForUser(uid: string): Promise<OrderRecord[]> {
  try {
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'>),
        id: d.id,
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchAllOrdersForAdmin(): Promise<OrderRecord[]> {
  try {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'>),
        id: d.id,
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function createOrderInDb(order: OrderRecord, uid: string): Promise<OrderRecord> {
  const id = safeId(order.id || `ord_${Date.now()}`);
  const nowIso = new Date().toISOString();
  const statusHistory = [
    { status: 'pending' as OrderStatus, at: nowIso, note: 'Commande enregistrée' },
  ];
  const payload = stripUndefined({
    userId: uid,
    reference: order.reference.slice(0, 40),
    trackingCode: order.trackingCode.slice(0, 40),
    customerName: order.customerName.slice(0, 120),
    customerEmail: order.customerEmail.slice(0, 160),
    customerPhone: (order.customerPhone || '—').slice(0, 40),
    billingAddress: order.billingAddress,
    shippingAddress: order.shippingAddress,
    countryCode: order.countryCode.slice(0, 8),
    city: order.city.slice(0, 80),
    address: order.address.slice(0, 240),
    currency: order.currency,
    subtotalEur: Number(order.subtotalEur) || 0,
    discountEur: Number(order.discountEur) || 0,
    promoCode: order.promoCode ? order.promoCode.slice(0, 40) : null,
    shippingEur: Number(order.shippingEur) || 0,
    vatIncludedEur: Number(order.vatIncludedEur) || 0,
    totalEur: Number(order.totalEur) || 0,
    paymentMethod: order.paymentMethod.slice(0, 100),
    paymentRail: order.paymentRail.slice(0, 100),
    dispatchHub: order.dispatchHub,
    status: 'pending',
    incoterm: order.incoterm,
    items: order.items.slice(0, 50),
    statusHistory,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'orders', id), payload);
    return {
      ...order,
      id,
      userId: uid,
      status: 'pending',
      statusHistory,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${id}`);
  }
}

export async function updateOrderStatusInDb(
  order: OrderRecord,
  newStatus: OrderStatus,
  note?: string
): Promise<void> {
  const id = safeId(order.id);
  const nextHistory = [
    ...(order.statusHistory || []),
    { status: newStatus, at: new Date().toISOString(), note: note || '' },
  ].slice(-30);
  try {
    await updateDoc(doc(db, 'orders', id), {
      status: newStatus,
      statusHistory: nextHistory,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${id}`);
  }
}

/* ---------- RETURNS ---------- */
export async function fetchReturnsForUser(uid: string): Promise<OrderReturn[]> {
  try {
    const q = query(collection(db, 'orderReturns'), where('userId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Omit<OrderReturn, 'id' | 'createdAt' | 'updatedAt'>),
        id: d.id,
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orderReturns');
  }
}

export async function fetchAllReturnsForAdmin(): Promise<OrderReturn[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orderReturns'), limit(60)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Omit<OrderReturn, 'id' | 'createdAt' | 'updatedAt'>),
        id: d.id,
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orderReturns');
  }
}

export async function createOrderReturnInDb(params: {
  userId: string;
  orderId: string;
  orderReference: string;
  customerEmail: string;
  reason: string;
}): Promise<void> {
  const id = `ret_${Date.now()}`;
  try {
    await setDoc(doc(db, 'orderReturns', id), {
      userId: params.userId,
      orderId: safeId(params.orderId),
      orderReference: params.orderReference.slice(0, 40),
      customerEmail: params.customerEmail.slice(0, 160),
      reason: params.reason.trim().slice(0, 1000),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orderReturns/${id}`);
  }
}

export async function updateOrderReturnInDb(
  returnId: string,
  status: OrderReturn['status'],
  adminNotes: string
): Promise<void> {
  const id = safeId(returnId);
  try {
    await updateDoc(doc(db, 'orderReturns', id), {
      status,
      adminNotes: adminNotes.slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orderReturns/${id}`);
  }
}

/* ---------- REVIEWS ---------- */
export async function fetchApprovedReviewsForProduct(productId: string): Promise<ProductReview[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('productId', '==', safeId(productId)),
      where('isApproved', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Omit<ProductReview, 'id' | 'createdAt'>),
        id: d.id,
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function fetchAllReviewsForAdmin(): Promise<ProductReview[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reviews'), limit(80)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...(data as Omit<ProductReview, 'id' | 'createdAt'>),
        id: d.id,
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function submitReviewInDb(params: {
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const id = `rev_${Date.now()}_${Math.floor(Math.random() * 999)}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      productId: safeId(params.productId),
      userId: params.userId,
      authorName: params.authorName.trim().slice(0, 100) || 'Client Astrani',
      rating: Math.min(5, Math.max(1, Math.round(params.rating))),
      comment: params.comment.trim().slice(0, 1000),
      isApproved: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
  }
}

export async function setReviewApprovalInDb(reviewId: string, isApproved: boolean): Promise<void> {
  const id = safeId(reviewId);
  try {
    await updateDoc(doc(db, 'reviews', id), {
      isApproved,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${id}`);
  }
}

export async function deleteReviewInDb(reviewId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', safeId(reviewId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

/* ---------- NEWSLETTER & CONTACT ---------- */
export async function subscribeNewsletterInDb(email: string, locale: 'fr' | 'en'): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const id = `sub_${Date.now()}_${Math.floor(Math.random() * 999)}`;
  try {
    await setDoc(doc(db, 'newsletterSubscribers', id), {
      email: normalized.slice(0, 160),
      locale,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `newsletterSubscribers/${id}`);
  }
}

export async function fetchNewsletterForAdmin(): Promise<NewsletterSubscriber[]> {
  try {
    const snap = await getDocs(query(collection(db, 'newsletterSubscribers'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        email: data.email,
        locale: data.locale,
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'newsletterSubscribers');
  }
}

export async function submitContactMessageInDb(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = `msg_${Date.now()}_${Math.floor(Math.random() * 999)}`;
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      name: params.name.trim().slice(0, 120),
      email: params.email.trim().toLowerCase().slice(0, 160),
      subject: params.subject.trim().slice(0, 140),
      message: params.message.trim().slice(0, 2000),
      status: 'new',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contactMessages/${id}`);
  }
}

export async function fetchContactMessagesForAdmin(): Promise<ContactMessage[]> {
  try {
    const snap = await getDocs(query(collection(db, 'contactMessages'), limit(80)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: data.name,
        email: data.email,
        subject: data.subject,
        message: data.message,
        status: data.status,
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contactMessages');
  }
}

export async function updateContactStatusInDb(
  msgId: string,
  status: ContactMessage['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'contactMessages', safeId(msgId)), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contactMessages/${msgId}`);
  }
}

/* ---------- CMS PAGES ---------- */
export async function fetchPublishedPagesFromDb(): Promise<CmsPage[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'pages'), where('isPublished', '==', true), limit(30))
    );
    return snap.docs.map((d) => ({ ...(d.data() as Omit<CmsPage, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pages');
  }
}

export async function fetchAllPagesForAdmin(): Promise<CmsPage[]> {
  try {
    const snap = await getDocs(query(collection(db, 'pages'), limit(40)));
    return snap.docs.map((d) => ({ ...(d.data() as Omit<CmsPage, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pages');
  }
}

export async function saveCmsPageToDb(page: CmsPage): Promise<void> {
  const id = safeId(page.slug || page.id);
  try {
    await setDoc(doc(db, 'pages', id), {
      slug: id.slice(0, 100),
      title: { fr: page.title.fr.slice(0, 160), en: page.title.en.slice(0, 160) },
      subtitle: { fr: page.subtitle.fr.slice(0, 300), en: page.subtitle.en.slice(0, 300) },
      sections: page.sections.slice(0, 25),
      isPublished: Boolean(page.isPublished),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pages/${id}`);
  }
}

export async function deleteCmsPageInDb(pageId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'pages', safeId(pageId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `pages/${pageId}`);
  }
}

/* ---------- EXPLICIT ADMIN-TRIGGERED SEEDING ---------- */
export async function seedDefaultsToFirestore(): Promise<void> {
  const batch = writeBatch(db);
  for (const p of ENRICHED_INITIAL_PRODUCTS) {
    const id = safeId(p.id);
    batch.set(
      doc(db, 'products', id),
      stripUndefined({
        ...p,
        salePriceEur: p.salePriceEur ?? null,
        image: p.image ?? null,
        imagePosition: p.imagePosition ?? null,
        lifestyleImage: p.lifestyleImage ?? null,
        whatsappLink: p.whatsappLink ?? null,
        updatedAt: serverTimestamp(),
      })
    );
  }
  await batch.commit();

  for (const pc of INITIAL_PROMO_CODES) {
    await savePromoCodeToDb(pc);
  }
  for (const pr of INITIAL_PROMOTIONS) {
    await savePromotionToDb(pr);
  }
  for (const pg of INITIAL_CMS_PAGES) {
    await saveCmsPageToDb(pg);
  }
  await saveSiteSettingsToDb(DEFAULT_SITE_SETTINGS);
}
