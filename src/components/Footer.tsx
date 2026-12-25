import { Check, ArrowRight, Instagram, Facebook, Linkedin } from 'lucide-react';
import { useState } from 'react';
import { Currency, GenderFilter, Locale, RouteView } from '../types/astrani';
import { subscribeNewsletterInDb } from '../lib/firestoreService';
import { Reveal } from './Reveal';
import { BRAND_LOGO_OFFICIAL } from '../data/defaults';

interface FooterProps {
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
  onNavigate: (route: RouteView) => void;
  onSelectCollectionGender: (gender: GenderFilter) => void;
  onOpenCart: () => void;
  onOpenPage: (slug: string) => void;
  onOpenGdpr: () => void;
}

const SOCIAL_LINKS = [
  {
    platform: 'Instagram',
    url: 'https://www.instagram.com/astranishoes?igsh=MTFlczdpZ2hoeTdzZA==',
    Icon: Instagram,
  },
  {
    platform: 'Facebook',
    url: 'https://www.facebook.com/share/1GQ6yhrtCD/?mibextid=wwXIfr',
    Icon: Facebook,
  },
  {
    platform: 'LinkedIn',
    url: 'https://www.linkedin.com/company/astranigroup/',
    Icon: Linkedin,
  },
];

export function Footer({
  locale,
  onLocaleChange,
  currency,
  onCurrencyChange,
  onNavigate,
  onSelectCollectionGender,
  onOpenCart,
  onOpenPage,
  onOpenGdpr,
}: FooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleaned)) {
      setStatus('error');
      return;
    }
    setStatus('loading');
    try {
      await subscribeNewsletterInDb(cleaned, locale);
      setStatus('done');
      setEmail('');
    } catch {
      setStatus('error');
    }
  };

  return (
    <footer className="mt-24 bg-[#38251A] text-[#FAF6EE] no-print">
      <Reveal variant="fade-up">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-6 lg:px-10 py-14 lg:py-16 grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand + Newsletter (-10%) */}
          <div className="md:col-span-4 space-y-5">
            <button
              type="button"
              onClick={() => onNavigate('boutique')}
              className="inline-block text-left hover:opacity-85 transition-opacity cursor-pointer"
              aria-label="ASTRANI Accueil"
            >
              <span className="flex items-center gap-3">
                <span className="inline-flex items-center justify-center rounded-lg bg-white p-0.5 shrink-0">
                  <img
                    src={BRAND_LOGO_OFFICIAL}
                    alt=""
                    className="h-7 md:h-8 w-auto object-contain"
                  />
                </span>
                <span
                  translate="no"
                  className="notranslate font-display text-3xl md:text-4xl tracking-[0.25em] text-cream uppercase block leading-none"
                >
                  ASTRANI
                </span>
              </span>
              <span className="text-[9px] uppercase tracking-[0.28em] text-[#d4af37] font-medium block mt-2">
                {locale === 'fr'
                  ? 'Votre objectif, votre état d’esprit : Brillez.'
                  : 'Your Goal, Your Mindset : Shine.'}
              </span>
            </button>
            <p className="text-[13px] leading-relaxed text-[#E3D8C8] max-w-sm">
              {locale === 'fr'
                ? "Souliers et mocassins d'exception en cuir véritable, façonnés à la main en Côte d'Ivoire — incarnant la Black Excellence."
                : "Exceptional genuine leather footwear and loafers handcrafted in Côte d'Ivoire — embodying Black Excellence."}
            </p>

            {/* Newsletter */}
            <form onSubmit={handleSubscribe} className="flex flex-col gap-2.5 pt-2 max-w-sm">
              <label
                htmlFor="newsletter-email"
                className="text-[11px] uppercase tracking-[0.16em] text-[#D9B24C] font-medium block"
              >
                {locale === 'fr' ? 'Newsletter' : 'Newsletter'}
              </label>
              <p className="text-[12.5px] leading-relaxed text-[#E3D8C8]/90">
                {locale === 'fr'
                  ? 'Recevez nos nouvelles créations, éditions limitées et récits d’atelier.'
                  : 'Receive our new releases, limited editions, and atelier stories.'}
              </p>
              <div className="flex items-center gap-2 p-1 rounded-full bg-[#FAF6EE]/10 border border-[#FAF6EE]/18 focus-within:border-[#D9B24C] transition-colors mt-0.5">
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status !== 'idle') setStatus('idle');
                  }}
                  placeholder={locale === 'fr' ? 'votre@email.fr' : 'your@email.com'}
                  className="flex-1 bg-transparent px-4 py-1.5 text-[13px] text-[#FAF6EE] placeholder:text-[#C9B9A4] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  aria-label={locale === 'fr' ? "S'inscrire" : 'Subscribe'}
                  className="w-8 h-8 rounded-full bg-[#D9B24C] text-[#38251A] flex items-center justify-center hover:bg-[#E7C66C] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {status === 'done' ? <Check className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
              {status === 'done' && (
                <p className="text-[12px] text-[#D9B24C]">
                  {locale === 'fr'
                    ? 'Merci ! Vous êtes inscrit(e) à la newsletter ASTRANI.'
                    : 'Thank you! You are subscribed to the ASTRANI newsletter.'}
                </p>
              )}
              {status === 'error' && (
                <p className="text-[12px] text-[#F2B5A7]">
                  {locale === 'fr'
                    ? 'Veuillez saisir une adresse e-mail valide.'
                    : 'Please enter a valid email address.'}
                </p>
              )}
            </form>

            {/* Social links from FooterSettingSeeder.php */}
            <div className="flex items-center gap-3 pt-2">
              {SOCIAL_LINKS.map(({ platform, url, Icon }) => (
                <a
                  key={platform}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={platform}
                  className="w-9 h-9 rounded-full border border-[#FAF6EE]/20 flex items-center justify-center text-[#E3D8C8] hover:text-[#D9B24C] hover:border-[#D9B24C] transition-colors"
                >
                  <Icon className="w-4 h-4" strokeWidth={1.6} />
                </a>
              ))}
            </div>
          </div>

          {/* Column 1: Boutique */}
          <div className="md:col-span-2 space-y-3 text-[13px]">
            <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#D9B24C] font-medium">
              {locale === 'fr' ? 'Boutique' : 'Boutique'}
            </h3>
            <ul className="space-y-2 text-[#E3D8C8]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCollectionGender('all')}
                  className="editorial-link hover:text-white cursor-pointer"
                >
                  {locale === 'fr' ? 'Toute la collection' : 'All Collection'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCollectionGender('homme')}
                  className="editorial-link hover:text-white cursor-pointer"
                >
                  {locale === 'fr' ? 'Mocassins Homme' : 'Men Loafers'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCollectionGender('femme')}
                  className="editorial-link hover:text-white cursor-pointer"
                >
                  {locale === 'fr' ? 'Collection Femme' : 'Women Collection'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="editorial-link hover:text-white cursor-pointer"
                >
                  {locale === 'fr' ? 'Mon Panier' : 'My Cart'}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 2: La Maison */}
          <div className="md:col-span-2 space-y-3 text-[13px]">
            <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#D9B24C] font-medium">
              {locale === 'fr' ? 'La Maison' : 'The House'}
            </h3>
            <ul className="space-y-2 text-[#E3D8C8]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPage('notre-histoire')}
                  className="editorial-link hover:text-white cursor-pointer"
                >
                  {locale === 'fr' ? 'Notre Histoire' : 'Our Story'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('maison')}
                  className="editorial-link hover:text-white cursor-pointer"
                >
                  {locale === 'fr' ? 'Savoir-Faire & Marque' : 'Craftsmanship'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('conseil')}
                  className="editorial-link hover:text-white cursor-pointer"
                >
                  {locale === 'fr' ? 'Nous Contacter' : 'Contact Us'}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Aide & Services */}
          <div className="md:col-span-2 space-y-3 text-[13px]">
            <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#D9B24C] font-medium">
              {locale === 'fr' ? 'Aide & Services' : 'Help & Services'}
            </h3>
            <ul className="space-y-2 text-[#E3D8C8]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('livraison')}
                  className="editorial-link hover:text-white cursor-pointer"
                >
                  {locale === 'fr' ? 'Suivi de commande' : 'Order Tracking'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPage('guide-des-tailles')}
                  className="editorial-link hover:text-white cursor-pointer"
                >
                  {locale === 'fr' ? 'Guide des tailles' : 'Size Guide'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenPage('cgv')}
                  className="editorial-link hover:text-white cursor-pointer"
                >
                  {locale === 'fr' ? 'Livraison & Retours' : 'Shipping & Returns'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('compte')}
                  className="editorial-link hover:text-white cursor-pointer"
                >
                  {locale === 'fr' ? 'Mon compte' : 'My Account'}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Préférences & Back-Office */}
          <div className="md:col-span-2 space-y-3 text-[13px]">
            <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#D9B24C] font-medium">
              {locale === 'fr' ? 'Préférences' : 'Preferences'}
            </h3>
            <div className="flex flex-wrap gap-2">
              <select
                aria-label={locale === 'fr' ? 'Langue' : 'Language'}
                value={locale}
                onChange={(e) => onLocaleChange(e.target.value as Locale)}
                className="rounded-xl bg-[#FAF6EE]/10 border border-[#FAF6EE]/18 px-3 py-2 text-[12px] text-[#FAF6EE] focus:outline-none focus:border-[#D9B24C]"
              >
                <option value="fr" className="text-[#38251A]">Français</option>
                <option value="en" className="text-[#38251A]">English</option>
              </select>
              <select
                aria-label={locale === 'fr' ? 'Devise' : 'Currency'}
                value={currency}
                onChange={(e) => onCurrencyChange(e.target.value as Currency)}
                className="rounded-xl bg-[#FAF6EE]/10 border border-[#FAF6EE]/18 px-3 py-2 text-[12px] text-[#FAF6EE] focus:outline-none focus:border-[#D9B24C]"
              >
                <option value="XOF" className="text-[#38251A]">FCFA</option>
                <option value="EUR" className="text-[#38251A]">EUR (€)</option>
                <option value="USD" className="text-[#38251A]">USD ($)</option>
                <option value="GBP" className="text-[#38251A]">GBP (£)</option>
              </select>
            </div>
            <div className="pt-2 space-y-1.5 text-[#E3D8C8]">
              <button
                type="button"
                onClick={onOpenGdpr}
                className="editorial-link text-left hover:text-white cursor-pointer block"
              >
                {locale === 'fr' ? 'Gérer mes cookies' : 'Manage cookies'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('gestion')}
                className="editorial-link text-left text-[#D9B24C] hover:text-white cursor-pointer block"
              >
                {locale === 'fr' ? 'Espace Gestion & Back-Office' : 'Back Office & Admin'}
              </button>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Bottom Legal Links matching FooterSettingSeeder.php */}
      <div className="border-t border-[#FAF6EE]/10">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-6 lg:px-10 py-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 text-[12px] text-[#D6C9B8]">
          <span>© Astrani SARL. {locale === 'fr' ? 'Tous droits réservés.' : 'All rights reserved.'}</span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => onOpenPage('mentions-legales')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {locale === 'fr' ? 'Mentions légales' : 'Legal Notice'}
            </button>
            <button
              type="button"
              onClick={() => onOpenPage('politique-confidentialite')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {locale === 'fr' ? 'Politique de confidentialité' : 'Privacy Policy'}
            </button>
            <button
              type="button"
              onClick={() => onOpenPage('cookies')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {locale === 'fr' ? 'Gestion des cookies' : 'Cookie Management'}
            </button>
            <button
              type="button"
              onClick={() => onOpenPage('cgv')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {locale === 'fr' ? 'Conditions Générales de Vente' : 'Terms & Conditions'}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
