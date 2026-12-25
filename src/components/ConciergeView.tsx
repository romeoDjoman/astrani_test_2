import { useState } from 'react';
import { Check, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { Locale, Product, SiteSettings } from '../types/astrani';
import { buildWhatsAppUrl, DEFAULT_WHATSAPP_NUMBER, formatPhoneDisplay } from '../utils/format';
import { submitContactMessageInDb } from '../lib/firestoreService';
import { Reveal } from './Reveal';

interface ConciergeViewProps {
  locale: Locale;
  products: Product[];
  settings: SiteSettings;
}

export function ConciergeView({ locale, products, settings }: ConciergeViewProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState(
    settings.contactSubjects[0] || 'Informations sur un produit'
  );
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [waProductId, setWaProductId] = useState(products[0]?.id || '');
  const [waSize, setWaSize] = useState('42');
  const [waCountry, setWaCountry] = useState('France');

  const whatsappNumber = settings.whatsappNumber || DEFAULT_WHATSAPP_NUMBER;
  const displayPhone = formatPhoneDisplay(whatsappNumber);

  const selectedProduct = products.find((p) => p.id === waProductId) || products[0];
  const waText = selectedProduct
    ? `Bonjour ASTRANI, je souhaite échanger au sujet du modèle ${selectedProduct.name[locale]} (${selectedProduct.sku}), pointure ${waSize}, livraison vers ${waCountry}.`
    : 'Bonjour ASTRANI, je souhaite être accompagné pour une commande.';

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      await submitContactMessageInDb({ name, email, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : locale === 'fr'
          ? 'Envoi impossible pour le moment.'
          : 'Unable to send message right now.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-14 space-y-12 animate-page-reveal">
      <header className="max-w-2xl space-y-3">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#965A2B] font-semibold">
          {locale === 'fr' ? 'Conciergerie & Contact' : 'Concierge & Contact'}
        </p>
        <h1 className="font-display text-[38px] sm:text-[48px] leading-tight text-[#38251A]">
          {locale === 'fr' ? 'Contactez-nous' : 'Contact Us'}
        </h1>
        <p className="text-[15px] text-[#63554A] leading-relaxed">
          {locale === 'fr'
            ? "Nous sommes à votre écoute pour toute question ou demande d'information. Écrivez-nous via le formulaire ou démarrez une conversation directe sur WhatsApp."
            : 'We are at your service for any questions or inquiries. Reach us via the form or start a direct conversation on WhatsApp.'}
        </p>
      </header>

      {/* Real contact details from ContactSettingSeeder.php */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-cream-soft rounded-2xl border border-transparent p-5 flex items-start gap-3.5 hover:bg-bone/65 transition-colors duration-200">
          <Phone className="w-5 h-5 text-[#965A2B] shrink-0 mt-0.5" strokeWidth={1.6} />
          <div>
            <p className="text-[11px] uppercase tracking-[0.15em] text-[#965A2B] font-semibold">
              {locale === 'fr' ? 'Téléphone & WhatsApp' : 'Phone & WhatsApp'}
            </p>
            <a
              href={`tel:${whatsappNumber.replace(/[^+0-9]/g, '')}`}
              className="text-[15px] font-medium text-[#38251A] hover:text-[#965A2B] transition-colors mt-0.5 block tabular-nums"
            >
              {displayPhone}
            </a>
          </div>
        </div>
        <div className="bg-cream-soft rounded-2xl border border-transparent p-5 flex items-start gap-3.5 hover:bg-bone/65 transition-colors duration-200">
          <Mail className="w-5 h-5 text-[#965A2B] shrink-0 mt-0.5" strokeWidth={1.6} />
          <div>
            <p className="text-[11px] uppercase tracking-[0.15em] text-[#965A2B] font-semibold">
              Email
            </p>
            <a
              href="mailto:contact@group-astrani.com"
              className="text-[15px] font-medium text-[#38251A] hover:text-[#965A2B] transition-colors mt-0.5 block"
            >
              contact@group-astrani.com
            </a>
          </div>
        </div>
        <div className="bg-cream-soft rounded-2xl border border-transparent p-5 flex items-start gap-3.5 hover:bg-bone/65 transition-colors duration-200">
          <MapPin className="w-5 h-5 text-[#965A2B] shrink-0 mt-0.5" strokeWidth={1.6} />
          <div>
            <p className="text-[11px] uppercase tracking-[0.15em] text-[#965A2B] font-semibold">
              {locale === 'fr' ? 'Adresse' : 'Address'}
            </p>
            <p className="text-[15px] font-medium text-[#38251A] mt-0.5">Abidjan, Côte d’Ivoire</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Contact form persisted in Firestore */}
        <Reveal variant="fade-up" className="lg:col-span-7">
          <form
            onSubmit={handleContactSubmit}
            className="bg-cream-soft rounded-3xl border border-transparent p-6 sm:p-9 space-y-5"
          >
            <h2 className="font-display text-[24px] text-[#38251A]">
              {locale === 'fr' ? 'Envoyez-nous un message' : 'Send us a message'}
            </h2>
            <p className="text-[13.5px] text-[#63554A] -mt-3">
              {locale === 'fr'
                ? 'Remplissez le formulaire ci-dessous et nous vous répondrons dans les plus brefs délais.'
                : 'Fill out the form below and our team will get back to you shortly.'}
            </p>

            {sent ? (
              <div className="rounded-2xl bg-[#EFE8DC] p-6 space-y-2 text-[#38251A]">
                <p className="inline-flex items-center gap-2 font-semibold">
                  <Check className="w-4 h-4 text-[#965A2B]" />
                  {locale === 'fr' ? 'Message bien reçu' : 'Message received'}
                </p>
                <p className="text-[13.5px] text-[#63554A]">
                  {locale === 'fr'
                    ? 'Notre équipe vous répondra dans les plus brefs délais.'
                    : 'Our concierge team will reply shortly.'}
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-2 px-4 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] text-[12.5px] cursor-pointer"
                >
                  {locale === 'fr' ? 'Écrire un autre message' : 'Send another message'}
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13.5px]">
                  <label className="flex flex-col gap-2">
                    <span className="font-medium text-[#38251A]">
                      {locale === 'fr' ? 'Nom complet' : 'Full name'}
                    </span>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5 focus:outline-none focus:border-[#965A2B]"
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    <span className="font-medium text-[#38251A]">Email</span>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5 focus:outline-none focus:border-[#965A2B]"
                    />
                  </label>
                </div>
                <label className="flex flex-col gap-2 text-[13.5px]">
                  <span className="font-medium text-[#38251A]">
                    {locale === 'fr' ? 'Sujet' : 'Subject'}
                  </span>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] px-3.5 py-2.5 focus:outline-none focus:border-[#965A2B]"
                  >
                    {settings.contactSubjects.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-2 text-[13.5px]">
                  <span className="font-medium text-[#38251A]">Message</span>
                  <textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full rounded-xl border border-[#38251A]/15 bg-[#FCF9F4] p-3.5 focus:outline-none focus:border-[#965A2B]"
                  />
                </label>
                {error && <p className="text-[12.5px] text-red-700">{error}</p>}
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13.5px] font-medium hover:bg-[#965A2B] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {sending
                      ? locale === 'fr'
                        ? 'Envoi…'
                        : 'Sending…'
                      : locale === 'fr'
                      ? 'Envoyer le message'
                      : 'Send Message'}
                  </span>
                </button>
              </>
            )}
          </form>
        </Reveal>

        {/* WhatsApp concierge builder */}
        <Reveal variant="fade-up" delay={2} className="lg:col-span-5">
          <div className="bg-[#38251A] text-[#FAF6EE] rounded-3xl p-6 sm:p-9 space-y-6 h-fit">
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#D9B24C] font-semibold">
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Business
              </p>
              <h2 className="font-display text-[26px] leading-snug">
                {locale === 'fr'
                  ? 'Vente assistée & conseil pointure'
                  : 'Assisted sales & sizing advice'}
              </h2>
              <p className="text-[13.5px] text-[#E5DACB] tabular-nums">
                {displayPhone} · {locale === 'fr' ? 'Assistance 6j/7 FR / EN' : 'Support 6 days/7 FR / EN'}
              </p>
            </div>

            <div className="space-y-4 text-[13px]">
              <label className="flex flex-col gap-2">
                <span className="text-[#E5DACB]">{locale === 'fr' ? 'Modèle' : 'Model'}</span>
                <select
                  value={waProductId}
                  onChange={(e) => setWaProductId(e.target.value)}
                  className="w-full rounded-xl bg-white/10 border border-white/20 px-3.5 py-2.5 text-[#FAF6EE] focus:outline-none"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id} className="text-[#38251A]">
                      {p.name[locale]} ({p.sku})
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3.5">
                <label className="flex flex-col gap-2">
                  <span className="text-[#E5DACB]">{locale === 'fr' ? 'Pointure' : 'Size'}</span>
                  <input
                    value={waSize}
                    onChange={(e) => setWaSize(e.target.value)}
                    className="w-full rounded-xl bg-white/10 border border-white/20 px-3.5 py-2.5 text-[#FAF6EE]"
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[#E5DACB]">{locale === 'fr' ? 'Pays' : 'Country'}</span>
                  <input
                    value={waCountry}
                    onChange={(e) => setWaCountry(e.target.value)}
                    className="w-full rounded-xl bg-white/10 border border-white/20 px-3.5 py-2.5 text-[#FAF6EE]"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-2xl bg-white/8 p-4 text-[12.5px] text-[#E5DACB] leading-relaxed">
              « {waText} »
            </div>

            <a
              href={buildWhatsAppUrl(waText, whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#D9B24C] text-[#241913] text-[14px] font-semibold hover:bg-[#FAF6EE] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{locale === 'fr' ? 'Ouvrir WhatsApp' : 'Open WhatsApp'}</span>
            </a>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
