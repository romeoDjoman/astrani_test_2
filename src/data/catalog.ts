import { Product } from '../types/astrani';

export const HERO_CAMPAIGN_IMAGE = '/src/assets/brand/hero-134A0573.jpg';

const MOC_COGNAC = '/src/assets/brand/moc-cognac.jpg';
const MOC_CAFE = '/src/assets/brand/moc-cafe.jpg';
const MOC_BORDEAUX = '/src/assets/brand/moc-bordeaux.jpg';
const MOC_NOIR = '/src/assets/brand/moc-noir.jpg';
const HERO_1 = '/src/assets/brand/hero-134A0573.jpg';
const HERO_2 = '/src/assets/brand/hero-134A0557.jpg';
const HERO_MOC = '/src/assets/brand/hero-moccasin.jpg';
const HERO_MOC_2 = '/src/assets/brand/hero-moccasin2.png';
const CRAFT = '/src/assets/brand/craft.jpg';
const SAVOIR_FAIRE = '/src/assets/brand/hero-savoir-faire.jpg';
const OXFORD_IMG = '/src/assets/images/men_richelieu_oxford_1798111239149.jpg';
const MEN_LOAFER_IMG = '/src/assets/images/men_loafer_mocassin_1798111238607.jpg';
const WOMEN_PUMP_IMG = '/src/assets/images/women_pump_escarpin_1798111240135.jpg';

/**
 * Catalogue authentique de 19 modèles issu de astrani_ecommerce
 * (CategoryAndProductTranslationSeeder.php — IDs 64 à 93).
 */
export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'ast-64-the-strategist-smooth-leather',
    sku: 'AST-64',
    slug: 'the-strategist-smooth-leather',
    collection: 'Collection Homme',
    gender: 'homme',
    category: 'mocassins',
    name: {
      fr: 'Le Stratège — Cuir Lisse',
      en: 'The Strategist Smooth Leather',
    },
    subtitle: {
      fr: 'Mocassin homme 100 % cuir lisse pleine fleur, cousu main',
      en: "Men's 100% full-grain smooth leather loafer, hand-stitched",
    },
    description: {
      fr: 'Que ce soit dans la sphère personnelle ou professionnelle, l’authenticité et la prestance en disent long sur votre caractère. Notre modèle Le Stratège vous accompagne au quotidien. Façonné à la main en cuir pleine fleur de qualité supérieure, marchez avec distinction, confort et assurance.\n\nCaractéristiques :\n• Type : Mocassins homme\n• Matière : 100 % cuir lisse pleine fleur\n• Semelle extérieure : Caoutchouc antidérapant\n• Confection : Cousu main traditionnel\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "Whether in personal or professional spheres, authenticity and poise speak volumes about your character. Our model The Strategist accompanies you daily. Handcrafted from premium full-grain leather, walk with distinction, comfort and confidence.\n\nProduct features:\n• Type: Men's Loafers\n• Material: 100% Full-grain Smooth Leather\n• Outsole: Non-slip Rubber\n• Crafting: Traditional Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir lisse pleine fleur',
      en: '100% full-grain smooth leather',
    },
    construction: {
      fr: 'Cousu main traditionnel · Semelle caoutchouc antidérapante',
      en: 'Traditional hand-stitched · Non-slip rubber outsole',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 185,
    salePriceEur: 148,
    image: MOC_COGNAC,
    lifestyleImage: HERO_1,
    colorways: [
      { id: 'cognac', name: { fr: 'Cognac profond', en: 'Deep cognac' }, hex: '#965A2B', image: MOC_COGNAC },
      { id: 'cafe', name: { fr: 'Café sombre', en: 'Dark espresso' }, hex: '#38251A', image: MOC_CAFE },
      { id: 'noir', name: { fr: 'Noir intense', en: 'Obsidian black' }, hex: '#141413', image: MOC_NOIR },
    ],
    sizes: ['39', '40', '41', '42', '43', '44', '45'],
    stock: 20,
    featured: true,
    tag: { fr: 'Best-seller', en: 'Best-seller' },
    hsCode: '6403.59',
    weightGrams: 820,
  },
  {
    id: 'ast-65-the-strategist-grained-leather',
    sku: 'AST-65',
    slug: 'the-strategist-grained-leather',
    collection: 'Collection Homme',
    gender: 'homme',
    category: 'mocassins',
    name: {
      fr: 'Le Stratège — Cuir Grainé',
      en: 'The Strategist Grained Leather',
    },
    subtitle: {
      fr: 'Mocassin homme 100 % cuir grainé sélectionné',
      en: "Men's 100% grained leather loafer",
    },
    description: {
      fr: 'Une expression texturée d’autorité et d’élégance contemporaine. Façonné à la main à partir de cuir grainé rigoureusement sélectionné, ce modèle offre une résistance durable et un charme intemporel.\n\nCaractéristiques :\n• Type : Mocassins homme\n• Matière : 100 % cuir grainé\n• Semelle extérieure : Caoutchouc antidérapant\n• Confection : Cousu main traditionnel\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "A textured expression of authority and modern elegance. Handcrafted from rigorously selected grained leather, this piece offers enduring resilience and timeless charm.\n\nProduct features:\n• Type: Men's Loafers\n• Material: 100% Grained Leather\n• Outsole: Non-slip Rubber\n• Crafting: Traditional Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir grainé sélectionné',
      en: '100% selected grained leather',
    },
    construction: {
      fr: 'Cousu main traditionnel · Semelle caoutchouc antidérapante',
      en: 'Traditional hand-stitched · Non-slip rubber outsole',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 190,
    salePriceEur: 152,
    image: MOC_CAFE,
    lifestyleImage: HERO_2,
    colorways: [
      { id: 'cafe', name: { fr: 'Café grainé', en: 'Espresso grained' }, hex: '#38251A', image: MOC_CAFE },
      { id: 'noir', name: { fr: 'Noir grainé', en: 'Black grained' }, hex: '#141413', image: MOC_NOIR },
      { id: 'cognac', name: { fr: 'Cognac patiné', en: 'Burnished cognac' }, hex: '#965A2B', image: MOC_COGNAC },
    ],
    sizes: ['39', '40', '41', '42', '43', '44', '45'],
    stock: 18,
    featured: true,
    tag: { fr: 'Promo -20 %', en: '-20% Off' },
    hsCode: '6403.59',
    weightGrams: 840,
  },
  {
    id: 'ast-66-the-graceful-no-buckle',
    sku: 'AST-66',
    slug: 'the-graceful-no-buckle',
    collection: 'Collection Femme',
    gender: 'femme',
    category: 'mocassins',
    name: {
      fr: 'La Gracieuse (Sans Boucle)',
      en: 'The Graceful (No Buckle)',
    },
    subtitle: {
      fr: 'Mocassin femme minimaliste en cuir pleine fleur',
      en: "Women's minimalist premium leather loafer",
    },
    description: {
      fr: 'Des lignes pures et une sophistication féminine discrète. Conçu pour les femmes qui imposent naturellement leur présence sans ornement superflu.\n\nCaractéristiques :\n• Type : Mocassins femme\n• Matière : 100 % cuir premium\n• Semelle extérieure : Cuir ergonomique & caoutchouc\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "Pure lines and understated feminine sophistication. Designed for women who command presence effortlessly without unnecessary ornament.\n\nProduct features:\n• Type: Women's Loafers\n• Material: 100% Premium Leather\n• Outsole: Ergonomic Leather & Rubber\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir premium',
      en: '100% premium leather',
    },
    construction: {
      fr: 'Cousu main · Semelle ergonomique cuir & caoutchouc',
      en: 'Hand-stitched · Ergonomic leather & rubber outsole',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 165,
    salePriceEur: 132,
    image: MOC_BORDEAUX,
    lifestyleImage: SAVOIR_FAIRE,
    colorways: [
      { id: 'bordeaux', name: { fr: 'Bordeaux profond', en: 'Deep burgundy' }, hex: '#5A2129', image: MOC_BORDEAUX },
      { id: 'noir', name: { fr: 'Noir intense', en: 'Obsidian black' }, hex: '#141413', image: MOC_NOIR },
    ],
    sizes: ['36', '37', '38', '39', '40', '41', '42'],
    stock: 16,
    featured: true,
    tag: { fr: 'Signature Femme', en: "Women's icon" },
    hsCode: '6403.59',
    weightGrams: 520,
  },
  {
    id: 'ast-67-the-prestigious-glazed-leather',
    sku: 'AST-67',
    slug: 'the-prestigious-glazed-leather',
    collection: 'Collection Femme',
    gender: 'femme',
    category: 'mocassins',
    name: {
      fr: 'La Prestigieuse — Cuir Glacé',
      en: 'The Prestigious - Glazed Leather',
    },
    subtitle: {
      fr: 'Mocassin femme en cuir glacé lumineux',
      en: "Women's luminous glazed leather loafer",
    },
    description: {
      fr: 'Le sommet du luxe lumineux. Son cuir glacé d’une grande richesse capte la lumière et sublime toute silhouette habillée avec un raffinement absolu.\n\nCaractéristiques :\n• Type : Mocassins femme\n• Matière : 100 % cuir glacé\n• Semelle extérieure : Caoutchouc protecteur premium\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "The pinnacle of luminous luxury. Rich glazed leather captures the light and elevates any formal silhouette to pure refinement.\n\nProduct features:\n• Type: Women's Loafers\n• Material: 100% Glazed Leather\n• Outsole: Premium Protective Rubber\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir glacé',
      en: '100% glazed leather',
    },
    construction: {
      fr: 'Cousu main · Semelle protectrice premium',
      en: 'Hand-stitched · Premium protective rubber outsole',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 180,
    salePriceEur: 144,
    image: HERO_MOC_2,
    lifestyleImage: HERO_1,
    colorways: [
      { id: 'noir', name: { fr: 'Noir glacé', en: 'Glazed black' }, hex: '#141413', image: HERO_MOC_2 },
      { id: 'bordeaux', name: { fr: 'Bordeaux glacé', en: 'Glazed burgundy' }, hex: '#5A2129', image: MOC_BORDEAUX },
    ],
    sizes: ['36', '37', '38', '39', '40', '41'],
    stock: 12,
    featured: true,
    tag: { fr: 'Édition glacée', en: 'Glazed edit' },
    hsCode: '6403.59',
    weightGrams: 540,
  },
  {
    id: 'ast-68-the-graceful-with-buckle',
    sku: 'AST-68',
    slug: 'the-graceful-with-buckle',
    collection: 'Collection Femme',
    gender: 'femme',
    category: 'mocassins',
    name: {
      fr: 'La Gracieuse à Boucle',
      en: 'The Graceful with Buckle',
    },
    subtitle: {
      fr: 'Mocassin femme en cuir premium avec boucle dorée brossée',
      en: "Women's leather loafer with brushed gold buckle",
    },
    description: {
      fr: 'Un détail de boucle digne de la joaillerie vient sublimer un mocassin féminin classique. Confort et élégance réunis en parfaite harmonie.\n\nCaractéristiques :\n• Type : Mocassins femme\n• Matière : 100 % cuir premium\n• Boucle : Finition laiton doré brossé\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "Subtle jewelry-grade buckle detail elevating a classic feminine loafer. Comfort and elegance united in harmony.\n\nProduct features:\n• Type: Women's Loafers\n• Material: 100% Premium Leather\n• Buckle: Brushed Gold Finish\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir premium · Boucle dorée brossée',
      en: '100% premium leather · Brushed gold buckle',
    },
    construction: {
      fr: 'Cousu main · Confort souple quotidien',
      en: 'Hand-stitched · Everyday supple comfort',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 175,
    salePriceEur: 140,
    image: MOC_COGNAC,
    colorways: [
      { id: 'cognac', name: { fr: 'Cognac doré', en: 'Golden cognac' }, hex: '#965A2B', image: MOC_COGNAC },
      { id: 'bordeaux', name: { fr: 'Bordeaux', en: 'Burgundy' }, hex: '#5A2129', image: MOC_BORDEAUX },
      { id: 'noir', name: { fr: 'Noir', en: 'Black' }, hex: '#141413', image: MOC_NOIR },
    ],
    sizes: ['36', '37', '38', '39', '40', '41'],
    stock: 14,
    featured: false,
    hsCode: '6403.59',
    weightGrams: 530,
  },
  {
    id: 'ast-69-the-passionate',
    sku: 'AST-69',
    slug: 'the-passionate',
    collection: 'Collection Femme',
    gender: 'femme',
    category: 'mocassins',
    name: {
      fr: 'La Passionnée',
      en: 'The Passionate',
    },
    subtitle: {
      fr: 'Mocassin femme audacieux en veau sélectionné',
      en: "Bold women's loafer in selected calfskin",
    },
    description: {
      fr: 'Une silhouette audacieuse et singulière taillée pour les femmes visionnaires. Réalisée avec passion et une précision artisanale d’exception.\n\nCaractéristiques :\n• Type : Mocassins femme\n• Matière : 100 % cuir de veau sélectionné\n• Confection : Artisanale main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "A bold and distinctive silhouette tailored for visionary women. Made with passion and exceptional artisanal precision.\n\nProduct features:\n• Type: Women's Loafers\n• Material: 100% Selected Calfskin\n• Crafting: Handcrafted\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir de veau sélectionné',
      en: '100% selected calfskin',
    },
    construction: {
      fr: 'Confection artisanale main',
      en: 'Handcrafted artisan construction',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 170,
    image: MOC_BORDEAUX,
    colorways: [
      { id: 'bordeaux', name: { fr: 'Lie-de-vin', en: 'Oxblood' }, hex: '#5A2129', image: MOC_BORDEAUX },
      { id: 'cafe', name: { fr: 'Café', en: 'Espresso' }, hex: '#38251A', image: MOC_CAFE },
    ],
    sizes: ['36', '37', '38', '39', '40', '41'],
    stock: 10,
    featured: false,
    hsCode: '6403.59',
    weightGrams: 510,
  },
  {
    id: 'ast-71-objective-grained-leather',
    sku: 'AST-71',
    slug: 'objective-grained-leather',
    collection: 'Collection Mixte',
    gender: 'unisex',
    category: 'mocassins',
    name: {
      fr: 'Objectif — Cuir Grainé',
      en: 'Objective Grained Leather',
    },
    subtitle: {
      fr: 'Mocassin mixte en cuir grainé résistant',
      en: 'Unisex grained leather loafer built for movement',
    },
    description: {
      fr: 'Créé pour les leaders déterminés. Un cuir grainé conçu pour résister aux exigences du quotidien moderne avec un style irréprochable.\n\nCaractéristiques :\n• Type : Mocassins mixtes\n• Matière : 100 % cuir grainé\n• Semelle extérieure : Caoutchouc antidérapant\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "Created for purposeful leaders. Grained leather designed to withstand the rigors of modern journeys with flawless style.\n\nProduct features:\n• Type: Loafers\n• Material: 100% Grained Leather\n• Outsole: Non-slip Rubber\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir grainé',
      en: '100% grained leather',
    },
    construction: {
      fr: 'Cousu main · Semelle antidérapante',
      en: 'Hand-stitched · Non-slip rubber outsole',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 175,
    image: HERO_MOC,
    colorways: [
      { id: 'cafe', name: { fr: 'Café grainé', en: 'Espresso grained' }, hex: '#38251A', image: MOC_CAFE },
      { id: 'cognac', name: { fr: 'Cognac', en: 'Cognac' }, hex: '#965A2B', image: MOC_COGNAC },
      { id: 'noir', name: { fr: 'Noir', en: 'Black' }, hex: '#141413', image: MOC_NOIR },
    ],
    sizes: ['37', '38', '39', '40', '41', '42', '43', '44', '45'],
    stock: 22,
    featured: false,
    tag: { fr: 'Mixte', en: 'Unisex' },
    hsCode: '6403.59',
    weightGrams: 760,
  },
  {
    id: 'ast-73-timeless-gradient-sole',
    sku: 'AST-73',
    slug: 'timeless-gradient-sole',
    collection: 'Collection Homme',
    gender: 'homme',
    category: 'mocassins',
    name: {
      fr: 'Intemporel — Semelle Dégradée',
      en: 'Timeless Gradient Sole',
    },
    subtitle: {
      fr: 'Mocassin homme en cuir lisse avec semelle patinée à la main',
      en: "Men's smooth leather loafer with hand-patinated gradient sole",
    },
    description: {
      fr: 'Le design contemporain rencontre le savoir-faire patrimonial. Doté d’une semelle dégradée patinée à la main qui réinvente la chaussure moderne.\n\nCaractéristiques :\n• Type : Mocassins homme\n• Matière : 100 % cuir lisse\n• Semelle : Dégradée patinée à la main\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "Contemporary design meets heritage savoir-faire. Featuring an iconic hand-shaded gradient sole that redefines modern footwear.\n\nProduct features:\n• Type: Men's Loafers\n• Material: 100% Smooth Leather\n• Sole: Hand-patinated Gradient Sole\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir lisse pleine fleur',
      en: '100% smooth leather',
    },
    construction: {
      fr: 'Cousu main · Semelle dégradée patinée à la main',
      en: 'Hand-stitched · Hand-patinated gradient sole',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 195,
    salePriceEur: 156,
    image: MEN_LOAFER_IMG,
    lifestyleImage: HERO_1,
    colorways: [
      { id: 'cognac', name: { fr: 'Cognac dégradé', en: 'Gradient cognac' }, hex: '#965A2B', image: MOC_COGNAC },
      { id: 'cafe', name: { fr: 'Café foncé', en: 'Dark espresso' }, hex: '#38251A', image: MOC_CAFE },
    ],
    sizes: ['39', '40', '41', '42', '43', '44', '45'],
    stock: 15,
    featured: true,
    tag: { fr: 'Patine main', en: 'Hand patina' },
    hsCode: '6403.59',
    weightGrams: 810,
  },
  {
    id: 'ast-74-timeless-solid-sole',
    sku: 'AST-74',
    slug: 'timeless-solid-sole',
    collection: 'Collection Homme',
    gender: 'homme',
    category: 'mocassins',
    name: {
      fr: 'Intemporel — Semelle Unie',
      en: 'Timeless Solid Sole',
    },
    subtitle: {
      fr: 'Mocassin homme essentiel en cuir lisse pleine fleur',
      en: "Essential men's smooth leather loafer with solid tone sole",
    },
    description: {
      fr: 'Essentiel, intemporel et d’une élégance sans compromis. Un incontournable polyvalent pour toute garde-robe exigeante.\n\nCaractéristiques :\n• Type : Mocassins homme\n• Matière : 100 % cuir lisse\n• Semelle : Ton uni sobre\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "Essential, timeless and uncompromisingly elegant. A versatile staple for every discerning wardrobe.\n\nProduct features:\n• Type: Men's Loafers\n• Material: 100% Smooth Leather\n• Sole: Solid Tone Sole\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir lisse',
      en: '100% smooth leather',
    },
    construction: {
      fr: 'Cousu main · Semelle unie',
      en: 'Hand-stitched · Solid tone sole',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 180,
    salePriceEur: 144,
    image: MOC_CAFE,
    colorways: [
      { id: 'cafe', name: { fr: 'Café', en: 'Espresso' }, hex: '#38251A', image: MOC_CAFE },
      { id: 'noir', name: { fr: 'Noir', en: 'Black' }, hex: '#141413', image: MOC_NOIR },
    ],
    sizes: ['39', '40', '41', '42', '43', '44', '45'],
    stock: 19,
    featured: false,
    hsCode: '6403.59',
    weightGrams: 800,
  },
  {
    id: 'ast-76-objective-smooth-leather',
    sku: 'AST-76',
    slug: 'objective-smooth-leather',
    collection: 'Collection Homme',
    gender: 'homme',
    category: 'mocassins',
    name: {
      fr: 'Objectif — Cuir Lisse',
      en: 'Objective Smooth Leather',
    },
    subtitle: {
      fr: 'Mocassin homme épuré et affûté en cuir lisse',
      en: "Sleek, razor-sharp men's smooth leather loafer",
    },
    description: {
      fr: 'Épuré, raffiné et résolument structuré. Conçu pour la concentration, l’ambition et la distinction au quotidien.\n\nCaractéristiques :\n• Type : Mocassins homme\n• Matière : 100 % cuir lisse\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "Sleek, refined and razor-sharp. Built for focus, ambition and everyday distinction.\n\nProduct features:\n• Type: Men's Loafers\n• Material: 100% Smooth Leather\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir lisse',
      en: '100% smooth leather',
    },
    construction: {
      fr: 'Cousu main traditionnel',
      en: 'Traditional hand-stitched',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 175,
    image: MOC_NOIR,
    colorways: [
      { id: 'noir', name: { fr: 'Noir intense', en: 'Obsidian black' }, hex: '#141413', image: MOC_NOIR },
      { id: 'cognac', name: { fr: 'Cognac', en: 'Cognac' }, hex: '#965A2B', image: MOC_COGNAC },
    ],
    sizes: ['39', '40', '41', '42', '43', '44', '45'],
    stock: 17,
    featured: false,
    hsCode: '6403.59',
    weightGrams: 790,
  },
  {
    id: 'ast-78-the-corporate-glazed-leather',
    sku: 'AST-78',
    slug: 'the-corporate-glazed-leather',
    collection: 'Collection Executive',
    gender: 'unisex',
    category: 'mocassins',
    name: {
      fr: 'Le Corporate — Cuir Glacé',
      en: 'The Corporate Glazed Leather',
    },
    subtitle: {
      fr: 'Mocassin exécutif en cuir glacé brillant',
      en: 'Executive loafer in luminous glazed leather',
    },
    description: {
      fr: 'L’élégance distinguée des salles de conseil. Sa finition en cuir glacé est pensée pour les moments décisifs et une présence exécutive affirmée.\n\nCaractéristiques :\n• Type : Mocassins exécutifs\n• Matière : 100 % cuir glacé\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "Distinguished boardroom elegance. Glazed leather finish designed for decisive moments and executive presence.\n\nProduct features:\n• Type: Executive Loafers\n• Material: 100% Glazed Leather\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir glacé',
      en: '100% glazed leather',
    },
    construction: {
      fr: 'Cousu main · Finition miroir',
      en: 'Hand-stitched · Mirror glaze finish',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 195,
    image: MOC_NOIR,
    lifestyleImage: HERO_2,
    colorways: [
      { id: 'noir', name: { fr: 'Noir glacé', en: 'Glazed black' }, hex: '#141413', image: MOC_NOIR },
      { id: 'bordeaux', name: { fr: 'Bordeaux glacé', en: 'Glazed burgundy' }, hex: '#5A2129', image: MOC_BORDEAUX },
    ],
    sizes: ['38', '39', '40', '41', '42', '43', '44', '45'],
    stock: 13,
    featured: true,
    tag: { fr: 'Executive', en: 'Executive' },
    hsCode: '6403.59',
    weightGrams: 830,
  },
  {
    id: 'ast-80-the-corporate-dotted-leather',
    sku: 'AST-80',
    slug: 'the-corporate-dotted-leather',
    collection: 'Collection Executive',
    gender: 'unisex',
    category: 'mocassins',
    name: {
      fr: 'Le Corporate — Cuir Perforé',
      en: 'The Corporate Dotted Leather',
    },
    subtitle: {
      fr: 'Mocassin exécutif en cuir micro-texturé respirant',
      en: 'Executive loafer in micro-perforated textured leather',
    },
    description: {
      fr: 'Une texture subtilement micro-perforée offrant profondeur, respirabilité et allure sartoriale contemporaine.\n\nCaractéristiques :\n• Type : Mocassins exécutifs\n• Matière : 100 % cuir micro-texturé\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "Subtle micro-perforated texture offering depth, breathability and contemporary sartorial flair.\n\nProduct features:\n• Type: Executive Loafers\n• Material: 100% Micro-textured Leather\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir micro-texturé respirant',
      en: '100% micro-textured leather',
    },
    construction: {
      fr: 'Cousu main',
      en: 'Hand-stitched',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 190,
    image: MOC_CAFE,
    colorways: [
      { id: 'cafe', name: { fr: 'Café texturé', en: 'Textured espresso' }, hex: '#38251A', image: MOC_CAFE },
      { id: 'noir', name: { fr: 'Noir texturé', en: 'Textured black' }, hex: '#141413', image: MOC_NOIR },
    ],
    sizes: ['38', '39', '40', '41', '42', '43', '44', '45'],
    stock: 11,
    featured: false,
    hsCode: '6403.59',
    weightGrams: 800,
  },
  {
    id: 'ast-83-the-corporate-classic',
    sku: 'AST-83',
    slug: 'the-corporate-classic',
    collection: 'Collection Executive',
    gender: 'unisex',
    category: 'mocassins',
    name: {
      fr: 'Le Corporate Classique',
      en: 'The Corporate Classic',
    },
    subtitle: {
      fr: 'Le partenaire professionnel intemporel 100 % cuir',
      en: 'The ultimate 100% leather executive partner',
    },
    description: {
      fr: 'Le partenaire professionnel ultime. Fiable, sophistiqué et façonné avec une attention méticuleuse portée à chaque détail.\n\nCaractéristiques :\n• Type : Mocassins exécutifs\n• Matière : 100 % cuir véritable\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "The ultimate professional partner. Reliable, sophisticated and crafted with meticulous attention to detail.\n\nProduct features:\n• Type: Executive Loafers\n• Material: 100% Leather\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir véritable',
      en: '100% genuine leather',
    },
    construction: {
      fr: 'Cousu main traditionnel',
      en: 'Traditional hand-stitched',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 185,
    image: MOC_COGNAC,
    colorways: [
      { id: 'cognac', name: { fr: 'Cognac classique', en: 'Classic cognac' }, hex: '#965A2B', image: MOC_COGNAC },
      { id: 'noir', name: { fr: 'Noir classique', en: 'Classic black' }, hex: '#141413', image: MOC_NOIR },
    ],
    sizes: ['38', '39', '40', '41', '42', '43', '44', '45'],
    stock: 20,
    featured: false,
    hsCode: '6403.59',
    weightGrams: 820,
  },
  {
    id: 'ast-85-the-orator',
    sku: 'AST-85',
    slug: 'the-orator',
    collection: 'Collection Homme',
    gender: 'homme',
    category: 'mocassins',
    name: {
      fr: 'L’Orateur',
      en: 'The Orator',
    },
    subtitle: {
      fr: 'Mocassin homme à lignes éloquentes et confort suprême',
      en: "Eloquent men's loafer with clean lines and supreme comfort",
    },
    description: {
      fr: 'Un style éloquent pour ceux dont la parole et la présence forcent l’admiration. Des lignes épurées et un confort suprême.\n\nCaractéristiques :\n• Type : Mocassins homme\n• Matière : 100 % cuir premium\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "Eloquent styling for those whose words and presence command admiration. Clean lines and supreme comfort.\n\nProduct features:\n• Type: Men's Loafers\n• Material: 100% Premium Leather\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir premium',
      en: '100% premium leather',
    },
    construction: {
      fr: 'Cousu main traditionnel',
      en: 'Traditional hand-stitched',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 185,
    image: MOC_BORDEAUX,
    colorways: [
      { id: 'bordeaux', name: { fr: 'Bordeaux patiné', en: 'Burnished burgundy' }, hex: '#5A2129', image: MOC_BORDEAUX },
      { id: 'cafe', name: { fr: 'Café', en: 'Espresso' }, hex: '#38251A', image: MOC_CAFE },
    ],
    sizes: ['39', '40', '41', '42', '43', '44', '45'],
    stock: 14,
    featured: false,
    hsCode: '6403.59',
    weightGrams: 810,
  },
  {
    id: 'ast-88-the-audacious',
    sku: 'AST-88',
    slug: 'the-audacious',
    collection: 'Collection Homme',
    gender: 'homme',
    category: 'mocassins',
    name: {
      fr: 'L’Audacieux',
      en: 'The Audacious',
    },
    subtitle: {
      fr: 'Mocassin homme au caractère affirmé',
      en: "Fearless craftsmanship in a distinctive men's loafer",
    },
    description: {
      fr: 'Pour le pionnier qui assume sa singularité. Un confort incomparable et un savoir-faire artisanal sans concession.\n\nCaractéristiques :\n• Type : Mocassins homme\n• Matière : 100 % cuir sélectionné\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "For the trailblazer who embraces distinction. Unmatched comfort and fearless craftsmanship.\n\nProduct features:\n• Type: Men's Loafers\n• Material: 100% Selected Leather\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir sélectionné',
      en: '100% selected leather',
    },
    construction: {
      fr: 'Cousu main',
      en: 'Hand-stitched',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 190,
    salePriceEur: 152,
    image: HERO_1,
    colorways: [
      { id: 'cognac', name: { fr: 'Cognac profond', en: 'Deep cognac' }, hex: '#965A2B', image: MOC_COGNAC },
      { id: 'noir', name: { fr: 'Noir intense', en: 'Obsidian black' }, hex: '#141413', image: MOC_NOIR },
    ],
    sizes: ['39', '40', '41', '42', '43', '44', '45'],
    stock: 11,
    featured: false,
    tag: { fr: 'Promo -20 %', en: '-20% Off' },
    hsCode: '6403.59',
    weightGrams: 825,
  },
  {
    id: 'ast-90-the-strategist-smooth-women',
    sku: 'AST-90',
    slug: 'the-strategist-smooth-leather-women',
    collection: 'Collection Femme',
    gender: 'femme',
    category: 'mocassins',
    name: {
      fr: 'La Stratège — Cuir Lisse (Femme)',
      en: 'The Strategist Smooth Leather (Women)',
    },
    subtitle: {
      fr: 'Interprétation féminine de notre icône Le Stratège',
      en: 'The feminine interpretation of our iconic Strategist',
    },
    description: {
      fr: 'L’interprétation féminine de notre modèle emblématique Le Stratège. Parfaitement galbée pour conjuguer grâce, autorité et confort suprême.\n\nCaractéristiques :\n• Type : Mocassins femme\n• Matière : 100 % cuir lisse\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "The feminine interpretation of our iconic Strategist model. Perfectly contoured for grace, authority and supreme comfort.\n\nProduct features:\n• Type: Women's Loafers\n• Material: 100% Smooth Leather\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir lisse',
      en: '100% smooth leather',
    },
    construction: {
      fr: 'Cousu main',
      en: 'Hand-stitched',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 175,
    salePriceEur: 140,
    image: MOC_CAFE,
    colorways: [
      { id: 'cafe', name: { fr: 'Café', en: 'Espresso' }, hex: '#38251A', image: MOC_CAFE },
      { id: 'bordeaux', name: { fr: 'Bordeaux', en: 'Burgundy' }, hex: '#5A2129', image: MOC_BORDEAUX },
      { id: 'noir', name: { fr: 'Noir', en: 'Black' }, hex: '#141413', image: MOC_NOIR },
    ],
    sizes: ['36', '37', '38', '39', '40', '41'],
    stock: 15,
    featured: false,
    hsCode: '6403.59',
    weightGrams: 515,
  },
  {
    id: 'ast-91-the-strategist-buckled-loafer',
    sku: 'AST-91',
    slug: 'the-strategist-buckled-loafer',
    collection: 'Collection Femme',
    gender: 'femme',
    category: 'mocassins',
    name: {
      fr: 'La Stratège à Boucle',
      en: 'The Strategist Buckled Loafer',
    },
    subtitle: {
      fr: 'Mocassin femme à boucle métallique contemporaine',
      en: "Women's leather loafer with refined metal accent",
    },
    description: {
      fr: 'Rehaussé d’une boucle métallique raffinée, ce mocassin marie avec justesse design contemporain et héritage artisanal.\n\nCaractéristiques :\n• Type : Mocassins femme\n• Matière : 100 % cuir premium\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "Elevated with a refined metal accent, marrying contemporary design with artisanal heritage.\n\nProduct features:\n• Type: Women's Loafers\n• Material: 100% Premium Leather\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir premium · Boucle métallique',
      en: '100% premium leather · Metal buckle',
    },
    construction: {
      fr: 'Cousu main',
      en: 'Hand-stitched',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 185,
    image: MOC_NOIR,
    colorways: [
      { id: 'noir', name: { fr: 'Noir intense', en: 'Obsidian black' }, hex: '#141413', image: MOC_NOIR },
      { id: 'cognac', name: { fr: 'Cognac', en: 'Cognac' }, hex: '#965A2B', image: MOC_COGNAC },
    ],
    sizes: ['36', '37', '38', '39', '40', '41'],
    stock: 12,
    featured: false,
    hsCode: '6403.59',
    weightGrams: 535,
  },
  {
    id: 'ast-92-two-buckle-ballerinas',
    sku: 'AST-92',
    slug: 'two-buckle-ballerinas',
    collection: 'Collection Femme',
    gender: 'femme',
    category: 'escarpins',
    subCategory: 'Ballerines',
    name: {
      fr: 'Ballerines Double Boucle',
      en: 'Two-Buckle Ballerinas',
    },
    subtitle: {
      fr: 'Ballerines femme en cuir souple à double bride',
      en: "Women's soft leather double-buckle ballerinas",
    },
    description: {
      fr: 'Délicates, confortables et indéniablement chic. La double boucle apporte un caractère affirmé à votre mobilité quotidienne.\n\nCaractéristiques :\n• Type : Ballerines femme\n• Matière : 100 % cuir souple\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "Delicate, comfortable and undeniably chic. Double buckle detailing adds distinct character to everyday mobility.\n\nProduct features:\n• Type: Women's Ballerinas\n• Material: 100% Soft Leather\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir souple',
      en: '100% soft leather',
    },
    construction: {
      fr: 'Cousu main · Souplesse gantée',
      en: 'Hand-stitched · Glove-soft flexibility',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 155,
    image: WOMEN_PUMP_IMG,
    colorways: [
      { id: 'noir', name: { fr: 'Noir satiné', en: 'Satin black' }, hex: '#141413', image: WOMEN_PUMP_IMG },
      { id: 'bordeaux', name: { fr: 'Bordeaux', en: 'Burgundy' }, hex: '#5A2129', image: MOC_BORDEAUX },
    ],
    sizes: ['36', '37', '38', '39', '40', '41'],
    stock: 16,
    featured: true,
    tag: { fr: 'Ballerines', en: 'Ballerinas' },
    hsCode: '6403.59',
    weightGrams: 430,
  },
  {
    id: 'ast-93-oxford-shoe-the-formal',
    sku: 'AST-93',
    slug: 'oxford-shoe-the-formal',
    collection: 'Collection Homme',
    gender: 'homme',
    category: 'richelieus',
    name: {
      fr: 'Richelieu — Le Formel',
      en: 'Oxford Shoe - The Formal',
    },
    subtitle: {
      fr: 'Richelieu homme en cuir de veau pleine fleur',
      en: "Quintessential men's full-grain calfskin Oxford",
    },
    description: {
      fr: 'La quintessence du soulier habillé. Laçage fermé traditionnel et finition irréprochable pour les plus grandes occasions.\n\nCaractéristiques :\n• Type : Richelieu homme (Oxford)\n• Matière : 100 % cuir de veau pleine fleur\n• Confection : Cousu main\n• Origine : Façonné artisanalement en Côte d’Ivoire',
      en: "The quintessential formal dress shoe. Traditional closed lacing and pristine finish for life's grandest occasions.\n\nProduct features:\n• Type: Men's Oxford Shoes\n• Material: 100% Full-grain Calfskin\n• Crafting: Hand-stitched\n• Origin: Handcrafted in Côte d'Ivoire",
    },
    material: {
      fr: '100 % cuir de veau pleine fleur',
      en: '100% full-grain calfskin',
    },
    construction: {
      fr: 'Cousu main · Laçage fermé traditionnel',
      en: 'Hand-stitched · Traditional closed lacing',
    },
    originNote: {
      fr: 'Façonné artisanalement en Côte d’Ivoire',
      en: "Handcrafted in Côte d'Ivoire",
    },
    priceEur: 225,
    image: OXFORD_IMG,
    lifestyleImage: CRAFT,
    colorways: [
      { id: 'noir', name: { fr: 'Noir box-calf', en: 'Black box-calf' }, hex: '#141413', image: OXFORD_IMG },
      { id: 'cafe', name: { fr: 'Ébène patiné', en: 'Burnished ebony' }, hex: '#38251A', image: MOC_CAFE },
    ],
    sizes: ['39', '40', '41', '42', '43', '44', '45'],
    stock: 14,
    featured: true,
    tag: { fr: 'Grandes occasions', en: 'Formal icon' },
    hsCode: '6403.59',
    weightGrams: 900,
  },
];
