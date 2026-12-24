import { ArrowLeft, MapPin } from 'lucide-react';
import { CmsPage, Locale, PartnerEntry, SizeGuideConfig } from '../types/astrani';
import { Reveal } from './Reveal';

interface CmsPageViewProps {
  page: CmsPage | null;
  partners?: PartnerEntry[];
  sizeGuides?: SizeGuideConfig[];
  isPartnersView?: boolean;
  locale: Locale;
  onBack: () => void;
}

export function CmsPageView({
  page,
  partners = [],
  sizeGuides = [],
  isPartnersView = false,
  locale,
  onBack,
}: CmsPageViewProps) {
  if (isPartnersView) {
    return (
      <section className="max-w-[1180px] mx-auto px-5 sm:px-6 lg:px-10 py-14 space-y-12 animate-page-reveal">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[#63554A] hover:text-[#38251A] cursor-pointer"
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
              ? "Astrani collabore avec des organisations et des institutions d'excellence qui partagent nos valeurs d'élégance, d'artisanat haut de gamme et d'impact. Notre réseau constitue le pilier de nos initiatives stratégiques et culturelles. Le African Business Club est notre partenaire principal pour la promotion du savoir-faire africain et de nos créations artisanales à l'international."
              : 'ASTRANI collaborates with organizations and institutions of excellence that share our values of elegance, high craftsmanship, and impact. Our network is the pillar of our strategic and cultural initiatives. The African Business Club is our main partner promoting African craftsmanship and emerging luxury internationally.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {partners.map((partner, idx) => (
            <Reveal key={partner.id} variant="fade-up" delay={idx}>
              <div className="h-full bg-cream-soft rounded-3xl border border-transparent p-7 flex flex-col justify-between gap-4 hover:bg-bone/65 transition-colors duration-200">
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
      <section className="max-w-[820px] mx-auto px-6 py-20 text-center space-y-4">
        <p className="text-[#63554A]">
          {locale === 'fr' ? 'Page introuvable.' : 'Page not found.'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2 rounded-full bg-[#38251A] text-[#FAF6EE] text-[13px] cursor-pointer"
        >
          {locale === 'fr' ? 'Retour' : 'Back'}
        </button>
      </section>
    );
  }

  const isSizeGuide = page.slug === 'guide-des-tailles';

  return (
    <section className="max-w-[900px] mx-auto px-5 sm:px-6 py-14 space-y-8 animate-page-reveal">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-[13px] font-medium text-[#63554A] hover:text-[#38251A] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{locale === 'fr' ? 'Retour à la boutique' : 'Back to shop'}</span>
      </button>

      <div className="bg-cream-soft rounded-3xl border border-transparent p-7 sm:p-12 space-y-8">
        <header className="space-y-2 border-b border-[#38251A]/10 pb-6">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#965A2B] font-semibold">
            Maison ASTRANI
          </p>
          <h1 className="font-display text-[34px] sm:text-[42px] leading-tight text-[#38251A]">
            {page.title[locale]}
          </h1>
          <p className="text-[15px] text-[#63554A]">{page.subtitle[locale]}</p>
        </header>

        <div className="space-y-7">
          {page.sections.map((section, idx) => (
            <div key={idx} className="space-y-2">
              <h2 className="font-display text-[22px] text-[#38251A]">
                {section.heading[locale]}
              </h2>
              <p className="text-[14.5px] leading-[1.75] text-[#63554A] whitespace-pre-line">
                {section.body[locale]}
              </p>
            </div>
          ))}
        </div>

        {/* Interactive Size Guide Table */}
        {isSizeGuide && sizeGuides.length > 0 && (
          <div className="pt-4 border-t border-[#38251A]/10 space-y-6">
            {sizeGuides.map((guide) => (
              <div key={guide.id} className="space-y-3">
                <h2 className="font-display text-[24px] text-[#38251A]">
                  {guide.title[locale]}
                </h2>
                <p className="text-[13.5px] text-[#63554A]">{guide.note[locale]}</p>
                <div className="overflow-x-auto border border-[#38251A]/12 rounded-2xl">
                  <table className="w-full text-left text-[13.5px]">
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
                        <tr key={row.eu} className="hover:bg-[#FAF6EE]/80 transition-colors">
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
      </div>
    </section>
  );
}
