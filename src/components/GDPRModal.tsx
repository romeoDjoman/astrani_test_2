import { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { GDPRPreferences, Locale } from '../types/astrani';

interface GDPRModalProps {
  open: boolean;
  locale: Locale;
  preferences: GDPRPreferences;
  onSave: (prefs: GDPRPreferences) => void;
  onClose: () => void;
}

export function GDPRModal({
  open,
  locale,
  preferences,
  onSave,
  onClose,
}: GDPRModalProps) {
  const [analytics, setAnalytics] = useState(preferences.analytics);
  const [marketing, setMarketing] = useState(preferences.marketing);

  if (!open) return null;

  const commit = (nextAnalytics: boolean, nextMarketing: boolean) => {
    onSave({
      essential: true,
      analytics: nextAnalytics,
      marketing: nextMarketing,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#241913]/50 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'fr' ? 'Préférences de confidentialité' : 'Privacy preferences'}
    >
      <div
        className="animate-modal-in w-full max-w-[540px] bg-[#FCF9F4] rounded-3xl border border-[#38251A]/10 p-6 sm:p-8 space-y-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#965A2B] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              RGPD / GDPR
            </p>
            <h2 className="font-display text-[26px] text-[#38251A]">
              {locale === 'fr' ? 'Gestion des cookies' : 'Cookie preferences'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#EFE8DC] text-[#38251A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[13.5px] text-[#63554A] leading-relaxed">
          {locale === 'fr'
            ? 'Nous utilisons des traceurs strictement nécessaires au fonctionnement du panier, de la devise et de votre session. Les mesures d’audience et marketing restent optionnelles.'
            : 'We use essential cookies strictly required for your bag, currency, and session. Analytics and marketing cookies are completely optional.'}
        </p>

        <div className="space-y-3 text-[13.5px]">
          <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-[#38251A]/8">
            <div>
              <p className="font-semibold text-[#38251A]">
                {locale === 'fr' ? 'Essentiels (toujours actifs)' : 'Essential (always active)'}
              </p>
              <p className="text-[12px] text-[#63554A]">
                {locale === 'fr'
                  ? 'Panier, authentification sécurisée et préférence de langue.'
                  : 'Shopping bag, secure authentication, and language preference.'}
              </p>
            </div>
            <span className="text-[11.5px] font-medium px-2.5 py-1 rounded-full bg-[#EFE8DC] text-[#38251A]">
              {locale === 'fr' ? 'Actif' : 'On'}
            </span>
          </div>

          <label className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-[#38251A]/8 cursor-pointer">
            <div>
              <p className="font-semibold text-[#38251A]">
                {locale === 'fr' ? 'Mesure d’audience' : 'Analytics'}
              </p>
              <p className="text-[12px] text-[#63554A]">
                {locale === 'fr'
                  ? 'Amélioration de l’expérience et des performances de la boutique.'
                  : 'Helps us improve storefront performance and usability.'}
              </p>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="w-4 h-4 accent-[#965A2B]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-[#38251A]/8 cursor-pointer">
            <div>
              <p className="font-semibold text-[#38251A]">
                {locale === 'fr' ? 'Marketing & offres privées' : 'Marketing & private offers'}
              </p>
              <p className="text-[12px] text-[#63554A]">
                {locale === 'fr'
                  ? 'Personnalisation de nos invitations et éditions limitées.'
                  : 'Tailored invitations and limited-edition notifications.'}
              </p>
            </div>
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="w-4 h-4 accent-[#965A2B]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => commit(false, false)}
            className="px-4 py-2.5 rounded-full border border-[#38251A]/15 text-[13px] font-medium text-[#38251A] hover:bg-[#EFE8DC] cursor-pointer"
          >
            {locale === 'fr' ? 'Tout refuser' : 'Reject all'}
          </button>
          <button
            type="button"
            onClick={() => commit(analytics, marketing)}
            className="px-4 py-2.5 rounded-full border border-[#965A2B]/40 text-[13px] font-medium text-[#965A2B] hover:bg-[#965A2B]/10 cursor-pointer"
          >
            {locale === 'fr' ? 'Enregistrer' : 'Save choices'}
          </button>
          <button
            type="button"
            onClick={() => commit(true, true)}
            className="px-5 py-2.5 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] cursor-pointer"
          >
            {locale === 'fr' ? 'Tout accepter' : 'Accept all'}
          </button>
        </div>
      </div>
    </div>
  );
}
