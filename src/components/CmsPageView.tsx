import { ArrowLeft, Mail, MapPin, MessageCircle } from 'lucide-react';
import { CmsPage, Locale, PartnerEntry, SizeGuideConfig } from '../types/astrani';
import {
  DEFAULT_WHATSAPP_NUMBER,
  buildWhatsAppUrl,
  formatPhoneDisplay,
} from '../utils/format';
import { Reveal } from './Reveal';

const LEGAL_NAV_ITEMS: { slug: string; label: { fr: string; en: string } }[] = [
  { slug: 'mentions-legales', label: { fr: 'Mentions légales', en: 'Legal Notice' } },
  {
    slug: 'politique-confidentialite',
    label: { fr: 'Confidentialité', en: 'Privacy Policy' },
  },
  { slug: 'cookies', label: { fr: 'Gestion des cookies', en: 'Cookie Management' } },
  { slug: 'cgv', label: { fr: 'Conditions de vente (CGV)', en: 'Terms of Sale' } },
];

function renderRichBody(text: string) {
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, bIdx) => {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const isBulletList = lines.length > 0 && lines.every((l) => l.startsWith('•'));

    if (isBulletList) {
      return (
        <ul key={bIdx} className="space-y-2.5 pt-1">
          {lines.map((line, lIdx) => {
            const clean = line.replace(/^•\s*/, '');
            const colonIdx = clean.indexOf(' : ');
            if (colonIdx > 0 && colonIdx < 42) {
              const label = clean.slice(0, colonIdx);
              const value = clean.slice(colonIdx + 3);
              return (
                <li
                  key={lIdx}
                  className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2 text-[14.5px] leading-[1.7] rounded-2xl bg-[#FAF6EE]/80 px-4 py-2.5"
                >
                  <span className="font-semibold text-[#38251A] shrink-0">{label} :</span>
                  <span className="text-[#63554A]">{value}</span>
                </li>
              );
            }
            const enColonIdx = clean.indexOf(': ');
            if (enColonIdx > 0 && enColonIdx < 42) {
              const label = clean.slice(0, enColonIdx);
              const value = clean.slice(enColonIdx + 2);
              return (
                <li
                  key={lIdx}
                  className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-2 text-[14.5px] leading-[1.7] rounded-2xl bg-[#FAF6EE]/80 px-4 py-2.5"
                >
                  <span className="font-semibold text-[#38251A] shrink-0">{label}:</span>
                  <span className="text-[#63554A]">{value}</span>
                </li>
              );
            }
            return (
              <li
                key={lIdx}
                className="flex items-start gap-3 text-[14.5px] leading-[1.7] text-[#5B4D42]"
              >
                <span
                  className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#965A2B]/65 shrink-0"
                  aria-hidden="true"
                />
                <span>{clean}</span>
              </li>
            );
          })}
        </ul>
      );
    }

    return (
      <div key={bIdx} className="space-y-3">
        {lines.map((line, lIdx) => (
          <p key={lIdx} className="text-[15px] leading-[1.8] text-[#5B4D42]">
            {line}
          </p>
        ))}
      </div>
    );
  });
}

interface CmsPageViewProps {
  page: CmsPage | null;
  partners?: PartnerEntry[];
  sizeGuides?: SizeGuideConfig[];
  isPartnersView?: boolean;
  locale: Locale;
  whatsappNumber?: string;
  onOpenPage?: (slug: string) => void;
  onBack: () => void;
}

export function CmsPageView({
  page,
  partners = [],
  sizeGuides = [],
  isPartnersView = false,
  locale,
  whatsappNumber = DEFAULT_WHATSAPP_NUMBER,
  onOpenPage,
  onBack,
}: CmsPageViewProps) {
  const displayPhone = formatPhoneDisplay(whatsappNumber);

  if (isPartnersView) {
    return (
      <section className="max-w-[1180px] mx-auto px-5 sm:px-6 lg:px-10 py-14 space-y-12 animate-page-reveal">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cream-soft text-[13px] font-medium text-[#63554A] hover:text-[#38251A] hover:bg-bone transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{locale === 'fr' ? 'Retour à la boutique' : 'Back to shop'}</span>
        </button>

        <div className="max-w-3xl space-y-4">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#965A2B] font-semibold">
            {locale === 'fr' ? 'RÉSEAU & COLLABORATIONS' : 'NETWORK & COLLABORATIONS'}
          </p>
          <h1 className="font-display text-[38px] sm:text-[48px] leading-tight text-[#38251A]">
            {locale === 'fr' ? "L'histoire de nos partenariats" : 'The Story of Our Partnerships'}
          </h1>
          <p className="text-[15.5px] text-[#63554A] leading-[1.8]">
            {locale === 'fr'
              ? "Astrani collabore avec des organisations et des institutions d'excellence qui partagent nos valeurs d'élégance, d'artisanat haut de gamme et d'impact. Notre réseau constitue le pilier de nos initiatives stratégiques et culturelles."
              : 'ASTRANI collaborates with organizations and institutions of excellence that share our values of elegance, high craftsmanship, and impact.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {partners.map((partner, idx) => (
            <Reveal key={partner.id} variant="fade-up" delay={idx}>
              <div className="h-full bg-cream-soft rounded-3xl p-7 flex flex-col justify-between gap-4 hover:bg-bone/65 transition-colors duration-200">
                <div className="space-y-2">
                  <p className="text-[10.5px] uppercase tracking-[0.2em] text-[#965A2B] font-semibold">
                    {idx === 0
                      ? locale === 'fr'
                        ? 'Partenaire principal'
                        : 'Main partner'
                      : locale === 'fr'
                      ? 'Partenaire'
                      : 'Partner'}
                  </p>
                  <h2 className="font-display text-[25px] text-[#38251A]">{partner.name}</h2>
                  <p className="text-[14px] text-[#63554A] leading-relaxed">
                    {partner.role[locale]}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#965A2B]">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{partner.location}</span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    );
  }

  if (!page) {
    return (
      <section className="max-w-[820px] mx-auto px-6 py-20 text-center space-y-5">
        <p className="font-display text-[28px] text-[#38251A]">
          {locale === 'fr' ? 'Page introuvable' : 'Page not found'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-6 py-3 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] font-medium hover:bg-[#965A2B] transition-colors cursor-pointer"
        >
          {locale === 'fr' ? 'Retour à la boutique' : 'Back to shop'}
        </button>
      </section>
    );
  }

  const isSizeGuide = page.slug === 'guide-des-tailles';
  const isLegalPage = LEGAL_NAV_ITEMS.some((item) => item.slug === page.slug);
  const showToc = page.sections.length >= 2;

  return (
    <section className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8 animate-page-reveal">
      {/* Top Bar: Back + Optional Legal Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cream-soft text-[13px] font-medium text-[#63554A] hover:text-[#38251A] hover:bg-bone transition-colors cursor-pointer w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{locale === 'fr' ? 'Retour à la boutique' : 'Back to shop'}</span>
        </button>

        {isLegalPage && onOpenPage && (
          <nav
            aria-label={locale === 'fr' ? 'Documents légaux' : 'Legal documents'}
            className="flex flex-wrap items-center gap-1.5"
          >
            {LEGAL_NAV_ITEMS.map((item) => {
              const active = page.slug === item.slug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => onOpenPage(item.slug)}
                  className={`px-3.5 py-2 rounded-full text-[12.5px] font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#38251A] text-[#FAF6EE]'
                      : 'bg-cream-soft text-[#63554A] hover:bg-bone hover:text-[#38251A]'
                  }`}
                >
                  {item.label[locale]}
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Editorial Header Card */}
      <Reveal variant="fade-up">
        <header className="rounded-3xl bg-bone/65 px-7 sm:px-12 py-10 sm:py-12 space-y-3">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#965A2B] font-semibold">
            {isLegalPage
              ? locale === 'fr'
                ? 'Informations légales · Maison ASTRANI'
                : 'Legal Information · House of ASTRANI'
              : 'Maison ASTRANI'}
          </p>
          <h1 className="font-display text-[36px] sm:text-[50px] leading-[1.06] text-[#38251A] max-w-3xl">
            {page.title[locale]}
          </h1>
          <p className="text-[15.5px] text-[#63554A] leading-relaxed max-w-2xl">
            {page.subtitle[locale]}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-2 text-[12.5px] text-[#63554A]">
            <span>ASTRANI SARL</span>
            <span aria-hidden="true">·</span>
            <span>Abidjan, Côte d’Ivoire</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {page.sections.length}{' '}
              {locale === 'fr'
                ? page.sections.length > 1
                  ? 'sections'
                  : 'section'
                : page.sections.length > 1
                ? 'sections'
                : 'section'}
            </span>
          </div>
        </header>
      </Reveal>

      {/* Main Content Grid */}
      <div className={showToc ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start' : 'space-y-6'}>
        {showToc && (
          <aside className="lg:col-span-4 lg:sticky lg:top-28">
            <div className="rounded-3xl bg-cream-soft p-6 sm:p-7 space-y-4">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#965A2B] font-semibold">
                {locale === 'fr' ? 'Sommaire' : 'Contents'}
              </p>
              <ol className="space-y-1.5">
                {page.sections.map((section, idx) => (
                  <li key={idx}>
                    <a
                      href={`#section-${idx + 1}`}
                      className="group flex items-baseline gap-3 px-3 py-2 rounded-xl text-[13.5px] text-[#5B4D42] hover:bg-bone/70 hover:text-[#38251A] transition-colors"
                    >
                      <span className="text-[12px] font-semibold text-[#965A2B] tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="leading-snug">{section.heading[locale]}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        )}

        <div className={showToc ? 'lg:col-span-8 space-y-5' : 'space-y-5 max-w-4xl'}>
          {page.sections.map((section, idx) => (
            <Reveal key={idx} variant="fade-up" delay={Math.min(idx, 3)}>
              <article
                id={`section-${idx + 1}`}
                className="scroll-mt-28 rounded-3xl bg-cream-soft p-7 sm:p-9 space-y-4"
              >
                <div className="flex items-baseline gap-3.5 border-b border-[#38251A]/8 pb-4">
                  <span className="font-display text-[26px] leading-none text-[#965A2B]/65 tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h2 className="font-display text-[24px] sm:text-[28px] leading-tight text-[#38251A]">
                    {section.heading[locale]}
                  </h2>
                </div>
                <div className="space-y-4">{renderRichBody(section.body[locale])}</div>
              </article>
            </Reveal>
          ))}

          {/* Interactive Size Guide Table */}
          {isSizeGuide && sizeGuides.length > 0 && (
            <div className="rounded-3xl bg-cream-soft p-7 sm:p-9 space-y-6">
              {sizeGuides.map((guide) => (
                <div key={guide.id} className="space-y-3">
                  <h2 className="font-display text-[26px] text-[#38251A]">
                    {guide.title[locale]}
                  </h2>
                  <p className="text-[14px] text-[#63554A]">{guide.note[locale]}</p>
                  <div className="overflow-x-auto rounded-2xl bg-[#FAF6EE]">
                    <table className="w-full text-left text-[13.5px] tabular-nums">
                      <thead className="bg-[#EFE8DC] text-[#38251A] text-[11px] uppercase tracking-[0.14em]">
                        <tr>
                          <th className="px-4 py-3 font-semibold">EU</th>
                          <th className="px-4 py-3 font-semibold">UK</th>
                          <th className="px-4 py-3 font-semibold">US</th>
                          <th className="px-4 py-3 font-semibold">CM</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#38251A]/8">
                        {guide.rows.map((row) => (
                          <tr key={row.eu} className="hover:bg-[#EFE8DC]/50 transition-colors">
                            <td className="px-4 py-2.5 font-semibold text-[#38251A]">{row.eu}</td>
                            <td className="px-4 py-2.5 text-[#63554A]">{row.uk}</td>
                            <td className="px-4 py-2.5 text-[#63554A]">{row.us}</td>
                            <td className="px-4 py-2.5 text-[#63554A]">{row.cm} cm</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Assistance Card */}
          <Reveal variant="fade-up">
            <div className="rounded-3xl bg-[#38251A] text-[#FAF6EE] p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1.5">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#D9B24C] font-semibold">
                  {locale === 'fr' ? 'Service Client' : 'Customer Service'}
                </p>
                <h2 className="font-display text-[26px] leading-snug">
                  {locale === 'fr'
                    ? 'Une question sur ce document ?'
                    : 'Any question about this document?'}
                </h2>
                <p className="text-[13.5px] text-[#E5DACB] tabular-nums">
                  {displayPhone} · contact@group-astrani.com
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href="mailto:contact@group-astrani.com"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#FAF6EE]/25 text-[#FAF6EE] text-[13px] font-medium hover:bg-[#FAF6EE]/10 transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4" />
                  <span>Email</span>
                </a>
                <a
                  href={buildWhatsAppUrl(
                    locale === 'fr'
                      ? `Bonjour ASTRANI, j'ai une question concernant la page « ${page.title.fr} ».`
                      : `Hello ASTRANI, I have a question regarding the "${page.title.en}" page.`,
                    whatsappNumber
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D9B24C] text-[#241913] text-[13px] font-semibold hover:bg-[#FAF6EE] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
