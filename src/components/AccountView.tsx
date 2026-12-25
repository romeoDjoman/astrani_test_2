import { useEffect, useState } from 'react';
import {
  FileText,
  Heart,
  LogOut,
  Mail,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  User as UserIcon,
  Check,
} from 'lucide-react';
import { AuthFormPanel } from './AuthFormPanel';
import { useAuth } from '../context/AuthContext';
import {
  createOrderReturnInDb,
  fetchOrdersForUser,
  fetchReturnsForUser,
} from '../lib/firestoreService';
import {
  AddressEntry,
  Currency,
  Locale,
  OrderRecord,
  OrderReturn,
  Product,
} from '../types/astrani';
import {
  formatPrice,
  getEffectivePriceEur,
  ORDER_STATUS_LABELS,
} from '../utils/format';

interface AccountViewProps {
  locale: Locale;
  currency: Currency;
  fxRates: Record<Currency, number>;
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onOpenInvoice: (order: OrderRecord) => void;
  onGoToShop: () => void;
}

type AccountTab = 'profil' | 'adresses' | 'commandes' | 'favoris';

const RETURN_STATUS_LABEL: Record<OrderReturn['status'], { fr: string; en: string }> = {
  pending: { fr: 'En attente', en: 'Pending' },
  approved: { fr: 'Accepté', en: 'Approved' },
  rejected: { fr: 'Refusé', en: 'Rejected' },
  refunded: { fr: 'Remboursé', en: 'Refunded' },
};

export function AccountView({
  locale,
  currency,
  fxRates,
  products,
  onSelectProduct,
  onOpenInvoice,
  onGoToShop,
}: AccountViewProps) {
  const {
    user,
    profile,
    authReady,
    favorites,
    resendVerification,
    refreshUserVerification,
    signOut,
    updateProfile,
    toggleFavorite,
  } = useAuth();
  const [verifyingMsg, setVerifyingMsg] = useState<string | null>(null);
  const [checkingVerify, setCheckingVerify] = useState(false);

  const [tab, setTab] = useState<AccountTab>('profil');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [returnsList, setReturnsList] = useState<OrderReturn[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Domicile');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrCountry, setAddrCountry] = useState('FR');

  const [returnOrder, setReturnOrder] = useState<OrderRecord | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);
  const [returnNotice, setReturnNotice] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFirstname(profile.firstname || '');
      setLastname(profile.lastname || '');
      setPhone(profile.phone || '');
      if (!addrName) {
        setAddrName(`${profile.firstname || ''} ${profile.lastname || ''}`.trim());
      }
      if (!addrPhone) setAddrPhone(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setReturnsList([]);
      return;
    }
    setLoadingOrders(true);
    Promise.all([fetchOrdersForUser(user.uid), fetchReturnsForUser(user.uid)])
      .then(([ords, rets]) => {
        setOrders(ords);
        setReturnsList(rets);
      })
      .catch((err) => {
        console.error('Could not load account orders:', err);
      })
      .finally(() => setLoadingOrders(false));
  }, [user]);

  if (!authReady) {
    return (
      <section className="max-w-[1120px] mx-auto px-6 py-20 text-center text-[#63554A]">
        {locale === 'fr' ? 'Chargement de votre espace…' : 'Loading your account…'}
      </section>
    );
  }

  if (!user) {
    return (
      <section className="max-w-[520px] mx-auto px-5 sm:px-6 py-14 sm:py-20 animate-page-reveal">
        <div className="bg-cream-soft rounded-3xl p-7 sm:p-10 space-y-6">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#EFE8DC] flex items-center justify-center text-[#38251A]">
            <UserIcon className="w-6 h-6" strokeWidth={1.6} />
          </div>
          <AuthFormPanel locale={locale} />
          <p className="text-[12px] text-center text-[#63554A]">
            {locale === 'fr'
              ? 'Authentification sécurisée · Données synchronisées sur tous vos appareils.'
              : 'Secure sign-in · Data synced across your devices.'}
          </p>
        </div>
      </section>
    );
  }

  const favoriteProducts = products.filter((p) => favorites.includes(p.id));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      await updateProfile({
        ...profile,
        firstname: firstname.trim(),
        lastname: lastname.trim(),
        phone: phone.trim(),
      });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !addrStreet.trim() || !addrCity.trim()) return;
    const nextEntry: AddressEntry = {
      id: `addr_${Date.now()}`,
      label: addrLabel.trim() || 'Adresse',
      fullName: addrName.trim() || `${profile.firstname} ${profile.lastname}`.trim(),
      phone: addrPhone.trim() || profile.phone || '',
      address: addrStreet.trim(),
      postalCode: addrPostal.trim(),
      city: addrCity.trim(),
      countryCode: addrCountry,
      isDefault: profile.addresses.length === 0,
    };
    await updateProfile({
      ...profile,
      addresses: [...profile.addresses, nextEntry],
    });
    setAddrStreet('');
    setAddrPostal('');
    setAddrCity('');
    setShowAddressForm(false);
  };

  const handleDeleteAddress = async (id: string) => {
    if (!profile) return;
    await updateProfile({
      ...profile,
      addresses: profile.addresses.filter((a) => a.id !== id),
    });
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnOrder || !returnReason.trim()) return;
    setSubmittingReturn(true);
    try {
      await createOrderReturnInDb({
        userId: user.uid,
        orderId: returnOrder.id,
        orderReference: returnOrder.reference,
        customerEmail: user.email || returnOrder.customerEmail,
        reason: returnReason.trim(),
      });
      const updatedReturns = await fetchReturnsForUser(user.uid);
      setReturnsList(updatedReturns);
      setReturnOrder(null);
      setReturnReason('');
      setReturnNotice(
        locale === 'fr'
          ? 'Votre demande de retour a bien été transmise à la maison Astrani.'
          : 'Your return request has been submitted to Maison Astrani.'
      );
      setTimeout(() => setReturnNotice(null), 5000);
    } finally {
      setSubmittingReturn(false);
    }
  };

  const tabs: { id: AccountTab; label: string; icon: typeof UserIcon; count?: number }[] = [
    { id: 'profil', label: locale === 'fr' ? 'Profil' : 'Profile', icon: UserIcon },
    {
      id: 'adresses',
      label: locale === 'fr' ? 'Adresses' : 'Addresses',
      icon: MapPin,
      count: profile?.addresses.length || 0,
    },
    {
      id: 'commandes',
      label: locale === 'fr' ? 'Commandes' : 'Orders',
      icon: Package,
      count: orders.length,
    },
    {
      id: 'favoris',
      label: locale === 'fr' ? 'Favoris' : 'Wishlist',
      icon: Heart,
      count: favoriteProducts.length,
    },
  ];

  return (
    <section className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-10 py-12 space-y-8 animate-page-reveal">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-cream-soft rounded-3xl border border-transparent p-6 sm:p-8">
        <div className="flex items-center gap-4">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover ring-2 ring-[#D9B24C]/40"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#38251A] text-[#FAF6EE] flex items-center justify-center font-display text-xl">
              {(profile?.firstname || user.displayName || 'A')[0]}
            </div>
          )}
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#965A2B] font-medium">
              {locale === 'fr' ? 'Espace Client' : 'Client Account'}
            </p>
            <h1 className="font-display text-[26px] text-[#38251A] leading-tight">
              {profile?.firstname || user.displayName} {profile?.lastname || ''}
            </h1>
            <p className="text-[13px] text-[#63554A]">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => signOut()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#38251A]/15 text-[13px] font-medium text-[#38251A] hover:bg-[#EFE8DC] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{locale === 'fr' ? 'Se déconnecter' : 'Sign out'}</span>
        </button>
      </div>

      {!user.emailVerified && (
        <div className="rounded-3xl bg-[#EFE8DC] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#965A2B] shrink-0 mt-0.5" />
            <div className="space-y-1 text-[13.5px]">
              <p className="font-semibold text-[#38251A]">
                {locale === 'fr'
                  ? 'Vérifiez votre adresse e-mail'
                  : 'Verify your email address'}
              </p>
              <p className="text-[#63554A] leading-relaxed">
                {locale === 'fr'
                  ? `Un lien de confirmation a été envoyé à ${user.email}. Cliquez dessus puis actualisez pour synchroniser votre profil, vos favoris et vos commandes.`
                  : `A confirmation link was sent to ${user.email}. Click it and refresh to sync your profile, wishlist, and orders.`}
              </p>
              {verifyingMsg && <p className="text-[#965A2B] font-medium pt-0.5">{verifyingMsg}</p>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              disabled={checkingVerify}
              onClick={async () => {
                setCheckingVerify(true);
                setVerifyingMsg(null);
                try {
                  const ok = await refreshUserVerification();
                  setVerifyingMsg(
                    ok
                      ? locale === 'fr'
                        ? 'Adresse e-mail confirmée !'
                        : 'Email verified!'
                      : locale === 'fr'
                      ? 'Pas encore confirmée — vérifiez votre boîte mail ou les spams.'
                      : 'Not verified yet — check your inbox or spam folder.'
                  );
                } finally {
                  setCheckingVerify(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] text-[12.5px] font-medium hover:bg-[#965A2B] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingVerify ? 'animate-spin' : ''}`} />
              <span>{locale === 'fr' ? 'J’ai vérifié' : 'I verified'}</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await resendVerification();
                setVerifyingMsg(
                  res.ok
                    ? locale === 'fr'
                      ? 'E-mail de vérification renvoyé.'
                      : 'Verification email resent.'
                    : locale === 'fr'
                    ? 'Patientez quelques instants avant de renvoyer.'
                    : 'Please wait a moment before resending.'
                );
              }}
              className="px-4 py-2 rounded-full bg-white text-[#38251A] text-[12.5px] font-medium hover:bg-[#FAF6EE] transition-colors cursor-pointer"
            >
              {locale === 'fr' ? 'Renvoyer' : 'Resend'}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-[13px] font-medium transition-all cursor-pointer ${
                active
                  ? 'bg-[#38251A] text-[#FAF6EE] '
                  : 'bg-white border border-[#38251A]/10 text-[#63554A] hover:text-[#38251A] hover:bg-[#EFE8DC]'
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={1.7} />
              <span>{t.label}</span>
              {typeof t.count === 'number' && (
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-[#FAF6EE]/20 text-[#FAF6EE]' : 'bg-[#EFE8DC] text-[#38251A]'
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {returnNotice && (
        <div className="rounded-2xl bg-[#EFE8DC] border border-[#965A2B]/30 px-5 py-3.5 text-[13.5px] text-[#38251A]">
          {returnNotice}
        </div>
      )}

      {tab === 'profil' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-cream-soft rounded-3xl border border-transparent p-6 sm:p-8 max-w-2xl space-y-5"
        >
          <h2 className="font-display text-[22px] text-[#38251A]">
            {locale === 'fr' ? 'Informations personnelles' : 'Personal information'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-2 text-[13px]">
              <span className="font-medium text-[#38251A]">{locale === 'fr' ? 'Prénom' : 'First name'}</span>
              <input
                type="text"
                value={firstname}
                onChange={(e) => setFirstname(e.target.value)}
                required
                className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5 text-[#241913] focus:outline-none focus:border-[#965A2B]"
              />
            </label>
            <label className="flex flex-col gap-2 text-[13px]">
              <span className="font-medium text-[#38251A]">{locale === 'fr' ? 'Nom' : 'Last name'}</span>
              <input
                type="text"
                value={lastname}
                onChange={(e) => setLastname(e.target.value)}
                className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5 text-[#241913] focus:outline-none focus:border-[#965A2B]"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-2 text-[13px]">
              <span className="font-medium text-[#38251A]">Email</span>
              <input
                type="email"
                value={user.email || ''}
                disabled
                className="w-full rounded-xl border border-[#38251A]/10 bg-[#EFE8DC]/60 px-3.5 py-2.5 text-[#63554A]"
              />
            </label>
            <label className="flex flex-col gap-2 text-[13px]">
              <span className="font-medium text-[#38251A]">{locale === 'fr' ? 'Téléphone' : 'Phone'}</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+225 07 00 00 00 00"
                className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5 text-[#241913] focus:outline-none focus:border-[#965A2B]"
              />
            </label>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-6 py-2.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13.5px] font-medium hover:bg-[#965A2B] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {savingProfile
                ? locale === 'fr'
                  ? 'Enregistrement…'
                  : 'Saving…'
                : locale === 'fr'
                ? 'Mettre à jour'
                : 'Save changes'}
            </button>
            {profileSaved && (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-[#965A2B] font-medium">
                <Check className="w-4 h-4" />
                {locale === 'fr' ? 'Profil enregistré' : 'Saved'}
              </span>
            )}
          </div>
        </form>
      )}

      {tab === 'adresses' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[22px] text-[#38251A]">
              {locale === 'fr' ? 'Carnet d’adresses' : 'Saved addresses'}
            </h2>
            <button
              type="button"
              onClick={() => setShowAddressForm((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{locale === 'fr' ? 'Ajouter' : 'Add'}</span>
            </button>
          </div>

          {showAddressForm && (
            <form
              onSubmit={handleAddAddress}
              className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4 max-w-2xl"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                <input
                  required
                  placeholder={locale === 'fr' ? 'Libellé (ex. Domicile, Bureau)' : 'Label'}
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5"
                />
                <input
                  required
                  placeholder={locale === 'fr' ? 'Nom complet' : 'Full name'}
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5"
                />
                <input
                  required
                  placeholder={locale === 'fr' ? 'Adresse complète' : 'Street address'}
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  className="sm:col-span-2 rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5"
                />
                <input
                  placeholder={locale === 'fr' ? 'Code postal' : 'Postal code'}
                  value={addrPostal}
                  onChange={(e) => setAddrPostal(e.target.value)}
                  className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5"
                />
                <input
                  required
                  placeholder={locale === 'fr' ? 'Ville' : 'City'}
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5"
                />
                <select
                  value={addrCountry}
                  onChange={(e) => setAddrCountry(e.target.value)}
                  className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5"
                >
                  <option value="FR">France</option>
                  <option value="BE">Belgique</option>
                  <option value="CH">Suisse</option>
                  <option value="GB">Royaume-Uni</option>
                  <option value="CI">Côte d’Ivoire</option>
                  <option value="SN">Sénégal</option>
                  <option value="US">États-Unis</option>
                </select>
                <input
                  placeholder={locale === 'fr' ? 'Téléphone' : 'Phone'}
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] cursor-pointer"
                >
                  {locale === 'fr' ? 'Enregistrer' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddressForm(false)}
                  className="px-5 py-2 rounded-full border border-[#38251A]/15 text-[13px] text-[#63554A] hover:bg-[#EFE8DC] cursor-pointer"
                >
                  {locale === 'fr' ? 'Annuler' : 'Cancel'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(profile?.addresses || []).length === 0 ? (
              <div className="md:col-span-2 bg-cream-soft rounded-3xl border border-transparent p-10 text-center text-[#63554A] text-[14px]">
                {locale === 'fr'
                  ? 'Aucune adresse enregistrée pour le moment.'
                  : 'No saved addresses yet.'}
              </div>
            ) : (
              profile?.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-cream-soft rounded-2xl border border-transparent p-5 flex justify-between gap-4"
                >
                  <div className="space-y-1 text-[13.5px]">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#965A2B] font-semibold">
                      {addr.label}
                    </p>
                    <p className="font-semibold text-[#38251A]">{addr.fullName}</p>
                    <p className="text-[#63554A]">{addr.address}</p>
                    <p className="text-[#63554A]">
                      {addr.postalCode} {addr.city} ({addr.countryCode})
                    </p>
                    {addr.phone && <p className="text-[12.5px] text-[#63554A]">{addr.phone}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    aria-label={locale === 'fr' ? 'Supprimer' : 'Delete'}
                    className="p-2 h-fit rounded-full text-[#63554A] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'commandes' && (
        <div className="space-y-4">
          {loadingOrders ? (
            <div className="bg-cream-soft rounded-3xl border border-transparent p-10 text-center text-[#63554A]">
              {locale === 'fr' ? 'Chargement de vos commandes…' : 'Loading orders…'}
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-cream-soft rounded-3xl border border-transparent p-12 text-center space-y-4">
              <p className="text-[#63554A]">
                {locale === 'fr'
                  ? 'Vous n’avez pas encore passé de commande.'
                  : 'You have not placed any orders yet.'}
              </p>
              <button
                type="button"
                onClick={onGoToShop}
                className="px-6 py-2.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] cursor-pointer"
              >
                {locale === 'fr' ? 'Découvrir la boutique' : 'Explore the boutique'}
              </button>
            </div>
          ) : (
            orders.map((ord) => {
              const existingReturn = returnsList.find((r) => r.orderId === ord.id);
              return (
                <div
                  key={ord.id}
                  className="bg-cream-soft rounded-3xl border border-transparent p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#38251A]/8 pb-4">
                    <div className="space-y-1">
                      <p className="font-mono text-[14px] font-semibold text-[#38251A]">
                        {ord.reference}
                      </p>
                      <p className="text-[12.5px] text-[#63554A]">
                        {new Date(ord.createdAt).toLocaleDateString(
                          locale === 'fr' ? 'fr-FR' : 'en-GB'
                        )}{' '}
                        · {ord.city} ({ord.countryCode}) · {ord.paymentMethod}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="px-3 py-1 rounded-full bg-[#EFE8DC] text-[#38251A] text-[12px] font-medium">
                        {ORDER_STATUS_LABELS[ord.status][locale]}
                      </span>
                      <span className="text-[15px] font-semibold text-[#38251A] tabular-nums">
                        {formatPrice(ord.totalEur, currency, locale, fxRates)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 text-[13px]">
                    {ord.items.map((it, i) => (
                      <div key={i} className="flex justify-between text-[#241913]">
                        <span>
                          {it.quantity}× {it.name}{' '}
                          <span className="text-[#63554A]">
                            ({it.colorway} · T.{it.size})
                          </span>
                        </span>
                        <span className="tabular-nums font-medium">
                          {formatPrice(it.unitEur * it.quantity, currency, locale, fxRates)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {ord.statusHistory && ord.statusHistory.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {ord.statusHistory.map((h, i) => (
                        <span
                          key={i}
                          className="text-[11px] px-2.5 py-1 rounded-full bg-[#FAF6EE] border border-[#38251A]/8 text-[#63554A]"
                        >
                          {ORDER_STATUS_LABELS[h.status][locale]} ·{' '}
                          {new Date(h.at).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB')}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <span className="font-mono text-[12px] text-[#63554A]">
                      {locale === 'fr' ? 'Suivi :' : 'Tracking:'} {ord.trackingCode}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenInvoice(ord)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#38251A]/15 text-[12.5px] font-medium text-[#38251A] hover:bg-[#EFE8DC] cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{locale === 'fr' ? 'Facture' : 'Invoice'}</span>
                      </button>
                      {ord.status === 'delivered' && !existingReturn && (
                        <button
                          type="button"
                          onClick={() => setReturnOrder(ord)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#965A2B]/30 text-[12.5px] font-medium text-[#965A2B] hover:bg-[#965A2B]/10 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{locale === 'fr' ? 'Demander un retour' : 'Request return'}</span>
                        </button>
                      )}
                      {existingReturn && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D9B24C]/20 text-[#38251A] text-[12px] font-medium">
                          {locale === 'fr' ? 'Retour :' : 'Return:'}{' '}
                          {RETURN_STATUS_LABEL[existingReturn.status][locale]}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'favoris' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {favoriteProducts.length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3 bg-cream-soft rounded-3xl border border-transparent p-12 text-center space-y-4">
              <p className="text-[#63554A]">
                {locale === 'fr'
                  ? 'Votre liste de favoris est vide.'
                  : 'Your wishlist is currently empty.'}
              </p>
              <button
                type="button"
                onClick={onGoToShop}
                className="px-6 py-2.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] cursor-pointer"
              >
                {locale === 'fr' ? 'Parcourir les collections' : 'Browse collections'}
              </button>
            </div>
          ) : (
            favoriteProducts.map((p) => {
              const img = p.colorways[0]?.image || p.image;
              return (
                <div
                  key={p.id}
                  className="bg-cream-soft rounded-2xl border border-transparent overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(p)}
                    className="aspect-[4/5] bg-[#EFE8DC] overflow-hidden cursor-pointer"
                  >
                    {img ? (
                      <img
                        src={img}
                        alt={p.name[locale]}
                        className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500"
                      />
                    ) : null}
                  </button>
                  <div className="p-4 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-[14.5px] text-[#38251A]">{p.name[locale]}</p>
                      <p className="text-[13px] text-[#965A2B] font-medium tabular-nums">
                        {formatPrice(getEffectivePriceEur(p), currency, locale, fxRates)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(p.id)}
                      aria-label={locale === 'fr' ? 'Retirer des favoris' : 'Remove from wishlist'}
                      className="p-2 rounded-full text-[#965A2B] hover:bg-[#EFE8DC] cursor-pointer"
                    >
                      <Heart className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Return Request Modal */}
      {returnOrder && (
        <div
          className="fixed inset-0 z-50 bg-[#241913]/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReturnOrder(null)}
        >
          <form
            onSubmit={handleSubmitReturn}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-cream-soft rounded-3xl border border-transparent p-7 space-y-5 shadow-2xl"
          >
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#965A2B] font-medium">
                {locale === 'fr' ? 'Droit de retour 14 jours' : '14-day return right'}
              </p>
              <h3 className="font-display text-[22px] text-[#38251A] mt-1">
                {returnOrder.reference}
              </h3>
            </div>
            <label className="flex flex-col gap-2 text-[13px]">
              <span className="font-medium text-[#38251A]">
                {locale === 'fr' ? 'Motif du retour ou échange' : 'Reason for return or exchange'}
              </span>
              <textarea
                required
                rows={4}
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder={
                  locale === 'fr'
                    ? 'Ex. Pointure trop petite, souhait d’échange en 42…'
                    : 'E.g. Size too small, request exchange for EU 42…'
                }
                className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] p-3 focus:outline-none focus:border-[#965A2B]"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReturnOrder(null)}
                className="px-4 py-2 rounded-full border border-[#38251A]/15 text-[13px] text-[#63554A] hover:bg-[#EFE8DC] cursor-pointer"
              >
                {locale === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submittingReturn}
                className="px-5 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] cursor-pointer"
              >
                {submittingReturn
                  ? locale === 'fr'
                    ? 'Envoi…'
                    : 'Sending…'
                  : locale === 'fr'
                  ? 'Envoyer la demande'
                  : 'Submit request'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
