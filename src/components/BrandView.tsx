import { ArrowDown, ArrowRight } from 'lucide-react';
import { Locale } from '../types/astrani';
import {
  BRAND_HERO_SAVOIR_FAIRE,
  BRAND_HISTOIRE_IMAGE,
  BRAND_PHILOSOPHIE_IMAGE,
  BRAND_VISION_IMAGE,
} from '../data/defaults';
import { ParallaxFrame, Reveal } from './Reveal';

interface BrandViewProps {
  locale: Locale;
  onExploreShop: () => void;
}

export function BrandView({ locale, onExploreShop }: BrandViewProps) {
  const values =
    locale === 'fr'
      ? [
          "En quête d'excellence et d'élégance authentique, nous avons fait du « 100% cuir » notre signature, incarnant ce que nous appelons « L'Esthétisme Éloquent », alliant confort absolu, finesse et distinction.",
          'Nous nous engageons dans des méthodes de confection éthiques et durables, respectueuses des artisans et des matériaux nobles, pour créer un impact positif et durable.',
          "Portés par l'exigence du détail et l'audace créative, nous veillons avec une rigueur absolue au respect de nos procédés de fabrication artisanale.",
        ]
      : [
          'In pursuit of excellence and authentic elegance, we have made "100% leather" our trademark, reflecting what we call "Eloquent Aestheticism" combining comfort, finesse and grace.',
          'We aspire to evolve towards ethical and sustainable production practices, respectful of the environment and local communities, to create a positive long-term impact.',
          'Driven by the desire to be identified as the avant-garde of innovation in African fashion, we meticulously ensure respect for our manufacturing processes.',
        ];

  return (
    <div className="animate-page-reveal">
      {/* Full-bleed Hero — Savoir-Faire & Héritage */}
      <section className="relative h-[72vh] min-h-[480px] max-h-[760px] w-full overflow-hidden bg-[#241913] flex items-center justify-center">
        <ParallaxFrame
          src={BRAND_HERO_SAVOIR_FAIRE}
          alt={locale === 'fr' ? 'Savoir-Faire & Héritage Astrani' : 'Astrani Craftsmanship & Heritage'}
          className="absolute inset-0 w-full h-full"
          intensity={34}
        />
        <div className="absolute inset-0 bg-[#241913]/52" />

        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto space-y-5 text-[#FAF6EE]">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#D9B24C] font-medium">
            {locale === 'fr' ? 'La Maison' : 'The House'}
          </p>
          <h1 className="font-display text-[44px] sm:text-[64px] lg:text-[78px] leading-[1.05] tracking-tight">
            {locale === 'fr' ? 'Savoir-Faire & Héritage' : 'Craftsmanship & Heritage'}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            const el = document.getElementById('philosophie');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-[#38251A]/85 hover:bg-[#38251A] text-[#FAF6EE] px-6 py-3 border border-[#FAF6EE]/20 backdrop-blur-md transition-colors cursor-pointer"
        >
          <span className="text-[11px] uppercase tracking-[0.22em] font-medium">
            {locale === 'fr' ? 'Découvrir la Maison' : 'Discover the House'}
          </span>
          <ArrowDown className="w-3.5 h-3.5 text-[#D9B24C] animate-scroll-cue" />
        </button>
      </section>

      {/* Section 1 — Notre Philosophie (image right) */}
      <section id="philosophie" className="py-20 md:py-28 max-w-[1400px] mx-auto px-6 md:px-12">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <Reveal variant="fade-right" className="lg:col-span-5 space-y-6">
            <div className="flex items-center gap-4">
              <span className="w-8 h-px bg-[#965A2B]" />
              <p className="text-[10.5px] uppercase tracking-[0.28em] text-[#965A2B] font-semibold">
                {locale === 'fr' ? 'Notre Philosophie' : 'Our Philosophy'}
              </p>
            </div>
            <h2 className="font-display text-[38px] md:text-[50px] leading-[1.1] text-[#38251A]">
              {locale === 'fr' ? 'Chez Astrani' : 'At ASTRANI,'}
            </h2>
            <p className="text-[15.5px] leading-[1.8] text-[#4E3F34]">
              {locale === 'fr'
                ? "Nous croyons que l'excellence réside dans l'authenticité et l'originalité. Pour nos clients, que nous appelons nos « Astres » car ils rayonnent par leur élégance et leur singularité, nous concevons des créations qui transcendent les tendances éphémères et offrent un morceau d'Afrique dans chaque confection. Notre promesse : des souliers d'une qualité supérieure, une histoire inspirante et l'occasion d'incarner la « Black Excellence »."
                : 'We believe that true excellence lies in authenticity and originality. For our clients, whom we proudly call our "Stars" as they radiate elegance and distinction, we craft pieces that transcend ephemeral trends and offer a piece of Africa in every creation. Our promise: superior quality footwear, an inspiring story, and the opportunity to embody "Black Excellence".'}
            </p>
          </Reveal>

          <div className="hidden lg:block lg:col-span-1" />

          <Reveal variant="curtain" delay={1} className="lg:col-span-6 relative">
            <ParallaxFrame
              src={BRAND_PHILOSOPHIE_IMAGE}
              alt={locale === 'fr' ? 'Notre Philosophie Astrani' : 'Astrani Philosophy'}
              className="aspect-[4/5] w-full bg-[#EFE8DC] shadow-lg"
              intensity={24}
            />
            <div className="hidden sm:block absolute -bottom-5 -left-5 w-28 h-28 border border-[#965A2B]/25 -z-10" />
          </Reveal>
        </div>
      </section>

      {/* Section 2 — Nos Valeurs (horizontal numbered scroller) */}
      <section className="py-20 md:py-28 bg-[#EFE8DC]/75 border-y border-[#38251A]/10">
        <div className="max-w-[1400px] mx-auto px-6 md:px-12">
          <Reveal variant="fade-up">
            <div className="flex items-center gap-4 mb-16 justify-center">
              <span className="w-12 h-px bg-[#965A2B]/50" />
              <p className="text-[10.5px] uppercase tracking-[0.28em] text-[#965A2B] font-semibold">
                {locale === 'fr' ? 'Nos Valeurs' : 'Our Values'}
              </p>
              <span className="w-12 h-px bg-[#965A2B]/50" />
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12">
            {values.map((text, i) => (
              <Reveal key={i} variant="fade-up" delay={i}>
                <article className="relative pt-8 h-full">
                  <span className="font-display text-7xl lg:text-8xl leading-none text-[#965A2B]/18 select-none pointer-events-none block mb-3">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="border-t border-[#965A2B]/30 pt-5">
                    <p className="text-[17px] lg:text-[18.5px] leading-[1.65] text-[#38251A] font-display italic">
                      « {text} »
                    </p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3 — Notre Vision (image left) */}
      <section className="py-20 md:py-28 max-w-[1400px] mx-auto px-6 md:px-12">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <Reveal variant="curtain" delay={1} className="lg:col-span-6 relative lg:order-1">
            <ParallaxFrame
              src={BRAND_VISION_IMAGE}
              alt={locale === 'fr' ? 'Notre Vision Astrani' : 'Astrani Vision'}
              className="aspect-[4/5] w-full bg-[#EFE8DC] shadow-lg"
              intensity={24}
            />
            <div className="hidden sm:block absolute -bottom-5 -right-5 w-28 h-28 border border-[#965A2B]/25 -z-10" />
          </Reveal>

          <div className="hidden lg:block lg:col-span-1 lg:order-2" />

          <Reveal variant="fade-left" className="lg:col-span-5 lg:order-3 space-y-6">
            <div className="flex items-center gap-4">
              <span className="w-8 h-px bg-[#965A2B]" />
              <p className="text-[10.5px] uppercase tracking-[0.28em] text-[#965A2B] font-semibold">
                {locale === 'fr' ? 'Notre Engagement' : 'Our Commitment'}
              </p>
            </div>
            <h2 className="font-display text-[38px] md:text-[50px] leading-[1.1] text-[#38251A]">
              {locale === 'fr' ? 'Notre Vision' : 'Our Vision'}
            </h2>
            <p className="text-[15.5px] leading-[1.8] text-[#4E3F34]">
              {locale === 'fr'
                ? "Astrani est le résultat d'une volonté profonde de promouvoir la « Black Excellence », afin de rendre hommage à la Terre Mère, notre chère Afrique, en valorisant son savoir-faire d'exception sur la scène internationale. Nous aspirons à devenir une référence majeure du soulier haut de gamme et un modèle entrepreneurial de « success-story made by Africa »."
                : 'ASTRANI is born from a profound desire to champion "Black Excellence", paying tribute to the Motherland, our beloved Africa, by elevating its exceptional craftsmanship on the international stage. We aspire to become a leading reference in premium footwear and an entrepreneurial model of a "success story made by Africa".'}
            </p>
          </Reveal>
        </div>
      </section>

      {/* Section 4 — Notre Histoire (image right) */}
      <section className="py-20 md:py-28 max-w-[1400px] mx-auto px-6 md:px-12 border-t border-[#38251A]/10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <Reveal variant="fade-right" className="lg:col-span-5 space-y-6">
            <div className="flex items-center gap-4">
              <span className="w-8 h-px bg-[#965A2B]" />
              <p className="text-[10.5px] uppercase tracking-[0.28em] text-[#965A2B] font-semibold">
                {locale === 'fr' ? 'Les Origines' : 'The Origins'}
              </p>
            </div>
            <h2 className="font-display text-[38px] md:text-[50px] leading-[1.1] text-[#38251A]">
              {locale === 'fr' ? 'Notre Histoire' : 'Our Story'}
            </h2>
            <p className="text-[15.5px] leading-[1.8] text-[#4E3F34]">
              {locale === 'fr'
                ? "Astrani est l'histoire de deux juristes africains, Paul et André, qui, animés par leur passion pour l'élégance et leur désir de valoriser l'artisanat africain, ont fondé une maison de souliers mêlant tradition et modernité. De leur parcours académique à Paris est née une amitié solide et une vision partagée."
                : 'ASTRANI is the story of two African legal professionals, Paul and André, whose shared passion for elegance and African craftsmanship led them to found a premium footwear house bridging heritage and contemporary design. Their academic journey in Paris fostered an enduring friendship and a unified vision.'}
            </p>
            <p className="text-[12px] uppercase tracking-[0.22em] text-[#965A2B] font-medium pt-1">
              {locale === 'fr' ? '— Paul & André, fondateurs' : '— Paul & André, founders'}
            </p>
            <div className="pt-3">
              <button
                type="button"
                onClick={onExploreShop}
                className="group/btn inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#38251A] text-[#FAF6EE] text-[12px] uppercase tracking-[0.18em] font-medium hover:bg-[#965A2B] transition-colors cursor-pointer"
              >
                <span>{locale === 'fr' ? 'Découvrir la collection' : 'Explore collection'}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
              </button>
            </div>
          </Reveal>

          <div className="hidden lg:block lg:col-span-1" />

          <Reveal variant="curtain" delay={1} className="lg:col-span-6 relative">
            <ParallaxFrame
              src={BRAND_HISTOIRE_IMAGE}
              alt={locale === 'fr' ? 'Notre Histoire Paul et André' : 'Our Story Paul and André'}
              className="aspect-[4/5] w-full bg-[#EFE8DC] shadow-lg"
              intensity={24}
            />
            <div className="hidden sm:block absolute -bottom-5 -left-5 w-28 h-28 border border-[#965A2B]/25 -z-10" />
          </Reveal>
        </div>
      </section>
    </div>
  );
}
