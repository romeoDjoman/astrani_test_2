import { ArrowDown, ArrowRight, MessageCircle } from 'lucide-react';
import { Locale } from '../types/astrani';
import {
  BRAND_HERO_SAVOIR_FAIRE,
  BRAND_HISTOIRE_IMAGE,
  BRAND_PHILOSOPHIE_IMAGE,
  BRAND_VISION_IMAGE,
} from '../data/defaults';
import { DEFAULT_WHATSAPP_NUMBER, buildWhatsAppUrl } from '../utils/format';
import { ParallaxFrame, Reveal } from './Reveal';

interface BrandViewProps {
  locale: Locale;
  whatsappNumber?: string;
  onExploreShop: () => void;
}

export function BrandView({
  locale,
  whatsappNumber = DEFAULT_WHATSAPP_NUMBER,
  onExploreShop,
}: BrandViewProps) {
  const values =
    locale === 'fr'
      ? [
          {
            title: 'L’Esthétisme Éloquent',
            text: "En quête d'excellence et d'élégance authentique, nous avons fait du « 100% cuir » notre signature, alliant confort absolu, finesse et distinction.",
          },
          {
            title: 'Engagement durable',
            text: 'Nous nous engageons dans des méthodes de confection éthiques et durables, respectueuses des artisans et des matériaux nobles, pour un impact positif.',
          },
          {
            title: 'Rigueur artisanale',
            text: "Portés par l'exigence du détail et l'audace créative, nous veillons avec une rigueur absolue au respect de nos procédés de fabrication artisanale.",
          },
        ]
      : [
          {
            title: 'Eloquent Aestheticism',
            text: 'In pursuit of excellence and authentic elegance, we have made "100% leather" our trademark, combining comfort, finesse and grace.',
          },
          {
            title: 'Lasting commitment',
            text: 'We evolve toward ethical and sustainable production practices, respectful of the environment and local communities, for a positive long-term impact.',
          },
          {
            title: 'Artisanal rigor',
            text: 'Driven by the desire to lead innovation in African craftsmanship, we meticulously ensure respect for every step of our manufacturing process.',
          },
        ];

  const pillars =
    locale === 'fr'
      ? [
          { value: '100 %', label: 'Cuir pleine fleur véritable' },
          { value: 'Abidjan', label: 'Savoir-faire artisanal ivoirien' },
          { value: '3 sem.', label: 'Confection & livraison max.' },
        ]
      : [
          { value: '100%', label: 'Genuine full-grain leather' },
          { value: 'Abidjan', label: 'Ivorian master craftsmanship' },
          { value: '3 wks', label: 'Production & delivery max.' },
        ];

  return (
    <div className="animate-page-reveal space-y-16 sm:space-y-24 pb-16 sm:pb-24">
      {/* Framed Rounded Hero matching homepage lookbook feel */}
      <section className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 pt-3">
        <div className="relative min-h-[480px] sm:min-h-[520px] lg:h-[68vh] lg:max-h-[680px] w-full overflow-hidden rounded-3xl bg-[#241913] flex items-end">
          <div className="absolute inset-0 w-full h-full">
            <ParallaxFrame
              src={BRAND_HERO_SAVOIR_FAIRE}
              alt={
                locale === 'fr'
                  ? 'Savoir-Faire & Héritage Astrani'
                  : 'Astrani Craftsmanship & Heritage'
              }
              className="w-full h-full"
              intensity={24}
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#241913]/88 via-[#241913]/45 to-[#241913]/15" />

          <div className="relative z-10 w-full px-6 sm:px-12 lg:px-16 pt-28 pb-9 sm:py-12 lg:pb-14 flex flex-col lg:flex-row lg:items-end justify-between gap-6 sm:gap-8 text-[#FAF6EE]">
            <div className="space-y-3 sm:space-y-4 max-w-3xl">
              <p className="text-[11px] uppercase tracking-[0.26em] text-[#D9B24C] font-semibold">
                {locale === 'fr' ? 'La Maison ASTRANI' : 'House of ASTRANI'}
              </p>
              <h1 className="font-display text-[36px] sm:text-[58px] lg:text-[72px] leading-[1.04] tracking-tight">
                {locale === 'fr' ? 'Savoir-Faire & Héritage' : 'Craftsmanship & Heritage'}
              </h1>
              <p className="text-[14.5px] sm:text-[16.5px] text-[#E8DFD2] leading-relaxed max-w-xl">
                {locale === 'fr'
                  ? 'Votre objectif, votre état d’esprit : Brillez. Des souliers façonnés à la main qui unissent tradition africaine et élégance contemporaine.'
                  : 'Your Goal, Your Mindset: Shine. Handcrafted footwear uniting African heritage and contemporary elegance.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('philosophie');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#FAF6EE] text-[#38251A] hover:bg-[#D9B24C] transition-colors duration-200 cursor-pointer shrink-0 w-fit"
            >
              <span className="text-[13px] font-semibold whitespace-nowrap">
                {locale === 'fr' ? 'Découvrir la Maison' : 'Discover the House'}
              </span>
              <ArrowDown className="w-4 h-4 animate-scroll-cue" />
            </button>
          </div>
        </div>
      </section>

      {/* Quiet Editorial Key Figures Strip */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10 -mt-8 sm:-mt-12">
        <Reveal variant="fade-up">
          <div className="bg-cream-soft rounded-3xl px-7 sm:px-12 py-8 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-10">
            {pillars.map((item, idx) => (
              <div
                key={idx}
                className={`space-y-1 ${
                  idx > 0 ? 'sm:border-l sm:border-[#38251A]/10 sm:pl-10' : ''
                }`}
              >
                <p className="font-display text-[36px] sm:text-[42px] leading-none text-[#38251A] tabular-nums">
                  {item.value}
                </p>
                <p className="text-[13.5px] text-[#63554A]">{item.label}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Section 1 — Notre Philosophie (image right) */}
      <section
        id="philosophie"
        className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10 scroll-mt-24"
      >
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <Reveal variant="fade-right" className="lg:col-span-5 space-y-6">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#965A2B] font-semibold">
              {locale === 'fr' ? 'Notre Philosophie' : 'Our Philosophy'}
            </p>
            <h2 className="font-display text-[36px] md:text-[50px] leading-[1.08] text-[#38251A]">
              {locale === 'fr' ? 'Chez Astrani' : 'At ASTRANI,'}
            </h2>
            <p className="text-[15.5px] leading-[1.82] text-[#4E3F34]">
              {locale === 'fr'
                ? "Nous croyons que l'excellence réside dans l'authenticité et l'originalité. Pour nos clients, que nous appelons nos « Astres » car ils rayonnent par leur élégance et leur singularité, nous concevons des créations qui transcendent les tendances éphémères et offrent un morceau d'Afrique dans chaque confection. Notre promesse : des souliers d'une qualité supérieure, une histoire inspirante et l'occasion d'incarner la « Black Excellence »."
                : 'We believe that true excellence lies in authenticity and originality. For our clients, whom we proudly call our "Stars" as they radiate elegance and distinction, we craft pieces that transcend ephemeral trends and offer a piece of Africa in every creation. Our promise: superior quality footwear, an inspiring story, and the opportunity to embody "Black Excellence".'}
            </p>
          </Reveal>

          <div className="hidden lg:block lg:col-span-1" />

          <Reveal variant="curtain" delay={1} className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden bg-bone">
              <ParallaxFrame
                src={BRAND_PHILOSOPHIE_IMAGE}
                alt={locale === 'fr' ? 'Notre Philosophie Astrani' : 'Astrani Philosophy'}
                className="aspect-[4/5] w-full rounded-3xl"
                intensity={22}
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 2 — Nos Valeurs (rounded soft bone container + 3 flat cream cards) */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10">
        <div className="rounded-3xl bg-bone/65 px-6 sm:px-12 py-14 sm:py-20 space-y-12">
          <Reveal variant="fade-up">
            <div className="text-center max-w-xl mx-auto space-y-3">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#965A2B] font-semibold">
                {locale === 'fr' ? 'Nos Valeurs' : 'Our Values'}
              </p>
              <h2 className="font-display text-[34px] sm:text-[44px] leading-tight text-[#38251A]">
                {locale === 'fr'
                  ? 'Trois principes fondateurs'
                  : 'Three guiding principles'}
              </h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {values.map((item, i) => (
              <Reveal key={i} variant="fade-up" delay={i}>
                <article className="h-full rounded-3xl bg-cream-soft p-7 sm:p-9 space-y-5 flex flex-col justify-between transition-colors duration-200 hover:bg-[#FAF6EE]">
                  <div className="space-y-4">
                    <span className="font-display text-[48px] leading-none text-[#965A2B]/40 tabular-nums block">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <h3 className="font-display text-[26px] leading-snug text-[#38251A]">
                      {item.title}
                    </h3>
                    <p className="text-[14.5px] leading-[1.75] text-[#63554A]">{item.text}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3 — Notre Vision (image left) */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <Reveal variant="curtain" delay={1} className="lg:col-span-6 lg:order-1">
            <div className="rounded-3xl overflow-hidden bg-bone">
              <ParallaxFrame
                src={BRAND_VISION_IMAGE}
                alt={locale === 'fr' ? 'Notre Vision Astrani' : 'Astrani Vision'}
                className="aspect-[4/5] w-full rounded-3xl"
                intensity={22}
              />
            </div>
          </Reveal>

          <div className="hidden lg:block lg:col-span-1 lg:order-2" />

          <Reveal variant="fade-left" className="lg:col-span-5 lg:order-3 space-y-6">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#965A2B] font-semibold">
              {locale === 'fr' ? 'Notre Engagement' : 'Our Commitment'}
            </p>
            <h2 className="font-display text-[36px] md:text-[50px] leading-[1.08] text-[#38251A]">
              {locale === 'fr' ? 'Notre Vision' : 'Our Vision'}
            </h2>
            <p className="text-[15.5px] leading-[1.82] text-[#4E3F34]">
              {locale === 'fr'
                ? "Astrani est le résultat d'une volonté profonde de promouvoir la « Black Excellence », afin de rendre hommage à la Terre Mère, notre chère Afrique, en valorisant son savoir-faire d'exception sur la scène internationale. Nous aspirons à devenir une référence majeure du soulier haut de gamme et un modèle entrepreneurial de « success-story made by Africa »."
                : 'ASTRANI is born from a profound desire to champion "Black Excellence", paying tribute to the Motherland, our beloved Africa, by elevating its exceptional craftsmanship on the international stage. We aspire to become a leading reference in premium footwear and an entrepreneurial model of a "success story made by Africa".'}
            </p>
          </Reveal>
        </div>
      </section>

      {/* Section 4 — Notre Histoire (image right) */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <Reveal variant="fade-right" className="lg:col-span-5 space-y-6">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#965A2B] font-semibold">
              {locale === 'fr' ? 'Les Origines' : 'The Origins'}
            </p>
            <h2 className="font-display text-[36px] md:text-[50px] leading-[1.08] text-[#38251A]">
              {locale === 'fr' ? 'Notre Histoire' : 'Our Story'}
            </h2>
            <p className="text-[15.5px] leading-[1.82] text-[#4E3F34]">
              {locale === 'fr'
                ? "Astrani est l'histoire de deux juristes africains, Paul et André, qui, animés par leur passion pour l'élégance et leur désir de valoriser l'artisanat africain, ont fondé une maison de souliers mêlant tradition et modernité. De leur parcours académique à Paris est née une amitié solide et une vision partagée."
                : 'ASTRANI is the story of two African legal professionals, Paul and André, whose shared passion for elegance and African craftsmanship led them to found a premium footwear house bridging heritage and contemporary design. Their academic journey in Paris fostered an enduring friendship and a unified vision.'}
            </p>
            <p className="text-[12.5px] uppercase tracking-[0.2em] text-[#965A2B] font-medium pt-1">
              {locale === 'fr' ? '— Paul & André, fondateurs' : '— Paul & André, founders'}
            </p>
          </Reveal>

          <div className="hidden lg:block lg:col-span-1" />

          <Reveal variant="curtain" delay={1} className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden bg-bone">
              <ParallaxFrame
                src={BRAND_HISTOIRE_IMAGE}
                alt={locale === 'fr' ? 'Notre Histoire Paul et André' : 'Our Story Paul and André'}
                className="aspect-[4/5] w-full rounded-3xl"
                intensity={22}
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Closing CTA Card */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-6 lg:px-10">
        <Reveal variant="fade-up">
          <div className="rounded-3xl bg-[#38251A] text-[#FAF6EE] px-7 sm:px-14 py-12 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#D9B24C] font-semibold">
                {locale === 'fr' ? 'Maison ASTRANI' : 'House of ASTRANI'}
              </p>
              <h2 className="font-display text-[32px] sm:text-[42px] leading-tight">
                {locale === 'fr'
                  ? 'Découvrez nos créations en cuir pleine fleur'
                  : 'Explore our full-grain leather creations'}
              </h2>
              <p className="text-[14.5px] text-[#E5DACB] leading-relaxed">
                {locale === 'fr'
                  ? 'Besoin d’un conseil pointure ou d’une commande personnalisée ? Notre conciergerie vous accompagne directement.'
                  : 'Need sizing advice or a bespoke order? Our concierge is ready to assist you directly.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onExploreShop}
                className="group/btn inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#FAF6EE] text-[#38251A] text-[13.5px] font-semibold hover:bg-[#D9B24C] transition-colors duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>{locale === 'fr' ? 'Voir la collection' : 'Explore collection'}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
              </button>
              <a
                href={buildWhatsAppUrl(
                  locale === 'fr'
                    ? 'Bonjour ASTRANI, je souhaite en savoir plus sur vos créations.'
                    : 'Hello ASTRANI, I would like to learn more about your creations.',
                  whatsappNumber
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#FAF6EE]/25 text-[#FAF6EE] text-[13.5px] font-medium hover:bg-[#FAF6EE]/10 transition-colors duration-200 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
