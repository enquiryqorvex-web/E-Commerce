/**
 * Local sample catalogue (offline fallback since Phase 3).
 * The live catalogue comes from the backend API; this data keeps the
 * storefront usable when the API is unreachable.
 */
import { unsplashGalleryView } from './images'

const COLORS = {
  black: { name: 'Black', hex: '#111111' },
  ivory: { name: 'Ivory', hex: '#f3eee4' },
  white: { name: 'White', hex: '#ffffff' },
  camel: { name: 'Camel', hex: '#b48a5a' },
  cognac: { name: 'Cognac', hex: '#8a4b2a' },
  navy: { name: 'Navy', hex: '#1d2840' },
  burgundy: { name: 'Burgundy', hex: '#5e1a24' },
  scarlet: { name: 'Scarlet', hex: '#b3202a' },
  blush: { name: 'Blush', hex: '#e2b4a6' },
  teal: { name: 'Teal', hex: '#13707a' },
  plum: { name: 'Plum', hex: '#5a1d4a' },
  indigo: { name: 'Indigo', hex: '#25304a' },
  sky: { name: 'Chambray', hex: '#6d88a8' },
  rust: { name: 'Rust', hex: '#b5694a' },
  sand: { name: 'Sand', hex: '#d9cbb6' },
  grey: { name: 'Grey Marl', hex: '#9b9b9b' },
  khaki: { name: 'Khaki', hex: '#7b7457' },
  gold: { name: 'Gold', hex: '#c9a45c' },
  natural: { name: 'Natural', hex: '#c8a46e' },
  marigold: { name: 'Marigold', hex: '#e3a72f' },
  sage: { name: 'Sage', hex: '#7d8f7a' },
}

const APPAREL_SIZES = ['XS', 'S', 'M', 'L', 'XL']
const SHOE_SIZES = ['36', '37', '38', '39', '40', '41', '42', '43', '44']

const catalogue = [
  // ─────────────── WOMEN ───────────────
  {
    id: 'w-001',
    slug: 'rosa-floral-wrap-dress',
    name: 'Rosa Floral Wrap Dress',
    category: 'women',
    subcategory: 'dresses',
    price: 10999,
    image: '1496747611176-843222e1e57c',
    colors: [COLORS.ivory, COLORS.blush],
    sizes: APPAREL_SIZES,
    badge: 'New',
    isNew: true,
    trending: true,
    rating: 4.8,
    reviews: 126,
    description:
      'A fluid wrap silhouette in lightweight viscose, printed with hand-painted roses. Flutter sleeves, a self-tie waist and a softly flared hem that moves with you.',
    details: ['100% EcoVero™ viscose', 'Self-tie waist', 'Midi length', 'Machine wash cold'],
  },
  {
    id: 'w-002',
    slug: 'crochet-fringe-poncho',
    name: 'Crochet Fringe Poncho',
    category: 'women',
    subcategory: 'knitwear',
    price: 7599,
    image: '1434389677669-e08b4cac3105',
    colors: [COLORS.ivory, COLORS.sand],
    sizes: ['One Size'],
    badge: 'Limited',
    isNew: true,
    rating: 4.6,
    reviews: 48,
    description:
      'Open-weave crochet in a soft cotton blend, finished with a long hand-knotted fringe. Effortless over swimwear or a slip dress.',
    details: ['80% cotton, 20% linen', 'Hand-finished fringe', 'One size', 'Hand wash'],
  },
  {
    id: 'w-003',
    slug: 'blush-utility-jogger',
    name: 'Blush Utility Jogger',
    category: 'women',
    subcategory: 'trousers',
    price: 5899,
    compareAtPrice: 8099,
    image: '1594633312681-425c7b97ccd1',
    colors: [COLORS.blush, COLORS.sand, COLORS.black],
    sizes: APPAREL_SIZES,
    badge: 'Sale',
    trending: true,
    rating: 4.5,
    reviews: 212,
    description:
      'A relaxed jogger in fluid crepe with flap utility pockets and elasticated cuffs. Dress it up with heels or down with sneakers.',
    details: ['Recycled polyester crepe', 'Elasticated waist & cuffs', 'Flap pockets', 'Machine wash'],
  },
  {
    id: 'w-004',
    slug: 'teal-satin-halter-jumpsuit',
    name: 'Teal Satin Halter Jumpsuit',
    category: 'women',
    subcategory: 'dresses',
    price: 13499,
    image: '1495385794356-15371f348c31',
    colors: [COLORS.teal, COLORS.black],
    sizes: APPAREL_SIZES,
    badge: 'Exclusive',
    isNew: true,
    rating: 4.7,
    reviews: 64,
    description:
      'Liquid satin cut into a plunging halter neckline with wide palazzo legs. An evening statement with the ease of a single piece.',
    details: ['Satin-finish crepe', 'Concealed back zip', 'Wide leg', 'Dry clean only'],
  },
  {
    id: 'w-005',
    slug: 'chevron-chunky-knit-sweater',
    name: 'Chevron Chunky Knit Sweater',
    category: 'women',
    subcategory: 'knitwear',
    price: 8399,
    image: '1475180098004-ca77a66827be',
    colors: [COLORS.camel, COLORS.ivory],
    sizes: APPAREL_SIZES,
    badge: 'Bestseller',
    bestseller: true,
    rating: 4.9,
    reviews: 341,
    description:
      'A bold chevron intarsia knitted in a cosy wool-alpaca blend. Slightly cropped with dropped shoulders for an easy, oversized fit.',
    details: ['50% wool, 30% alpaca, 20% polyamide', 'Relaxed fit', 'Ribbed trims', 'Hand wash'],
  },
  {
    id: 'w-006',
    slug: 'ruffled-organza-dress',
    name: 'Ruffled Organza Dress',
    category: 'women',
    subcategory: 'dresses',
    price: 16099,
    image: '1581044777550-4cfa60707c03',
    colors: [COLORS.blush],
    sizes: APPAREL_SIZES,
    badge: 'New',
    isNew: true,
    trending: true,
    rating: 4.8,
    reviews: 37,
    description:
      'Sheer flocked organza gathered into voluminous off-the-shoulder sleeves and tiered ruffles. Romantic, light and utterly modern.',
    details: ['Flocked organza', 'Fully lined', 'Elasticated neckline', 'Dry clean only'],
  },
  {
    id: 'w-007',
    slug: 'scarlet-draped-gown',
    name: 'Scarlet Draped Gown',
    category: 'women',
    subcategory: 'dresses',
    price: 21199,
    image: '1612336307429-8a898d10e223',
    colors: [COLORS.scarlet, COLORS.black],
    sizes: APPAREL_SIZES,
    badge: 'Limited',
    trending: true,
    rating: 4.9,
    reviews: 58,
    description:
      'A sculpted mini with a sweeping asymmetric drape that falls to the floor. Long sleeves, a high neck and pure red-carpet drama.',
    details: ['Stretch crepe', 'Asymmetric train', 'Concealed zip', 'Dry clean only'],
  },
  {
    id: 'w-008',
    slug: 'belted-floral-midi-dress',
    name: 'Belted Floral Midi Dress',
    category: 'women',
    subcategory: 'dresses',
    price: 11799,
    compareAtPrice: 15199,
    image: '1572804013309-59a88b7e92f1',
    colors: [COLORS.scarlet],
    sizes: APPAREL_SIZES,
    badge: 'Sale',
    bestseller: true,
    rating: 4.7,
    reviews: 189,
    description:
      'A full-skirted midi in crisp floral cotton, cinched with a woven raffia belt. Flutter sleeves and a wrap neckline complete the look.',
    details: ['100% organic cotton', 'Removable raffia belt', 'Side pockets', 'Machine wash cold'],
  },
  {
    id: 'w-009',
    slug: 'plum-off-shoulder-gown',
    name: 'Plum Off-Shoulder Gown',
    category: 'women',
    subcategory: 'dresses',
    price: 19499,
    image: '1566174053879-31528523f8ae',
    colors: [COLORS.plum, COLORS.black],
    sizes: APPAREL_SIZES,
    bestseller: true,
    rating: 4.8,
    reviews: 92,
    description:
      'A body-skimming column gown with a folded Bardot neckline. Heavy stretch jersey gives a sculpted, polished finish.',
    details: ['Heavyweight stretch jersey', 'Bardot neckline', 'Floor length', 'Dry clean only'],
  },
  {
    id: 'w-010',
    slug: 'tartan-wool-blazer',
    name: 'Tartan Wool Blazer',
    category: 'women',
    subcategory: 'outerwear',
    price: 15199,
    image: '1485968579580-b6d095142e6e',
    colors: [COLORS.navy],
    sizes: APPAREL_SIZES,
    badge: 'New',
    isNew: true,
    rating: 4.6,
    reviews: 73,
    description:
      'An oversized single-breasted blazer in a deep navy tartan. Padded shoulders, flap pockets and a relaxed, borrowed-from-the-boys fit.',
    details: ['70% wool, 30% polyester', 'Fully lined', 'Oversized fit', 'Dry clean only'],
  },
  {
    id: 'w-011',
    slug: 'burgundy-wool-coat',
    name: 'Burgundy Wool Coat',
    category: 'women',
    subcategory: 'outerwear',
    price: 24599,
    compareAtPrice: 33099,
    image: '1483985988355-763728e1935b',
    colors: [COLORS.burgundy, COLORS.camel],
    sizes: APPAREL_SIZES,
    badge: 'Sale',
    bestseller: true,
    trending: true,
    rating: 4.9,
    reviews: 267,
    description:
      'A double-faced wool coat with a dramatic funnel collar and clean, minimal lines. Warm, structured and endlessly elegant.',
    details: ['80% wool, 20% cashmere', 'Funnel collar', 'Concealed fastening', 'Dry clean only'],
  },
  {
    id: 'w-012',
    slug: 'rust-satin-bomber',
    name: 'Rust Satin Bomber',
    category: 'unisex',
    subcategory: 'outerwear',
    price: 10099,
    image: '1591047139829-d91aecb6caea',
    colors: [COLORS.rust, COLORS.black],
    sizes: APPAREL_SIZES,
    isNew: true,
    rating: 4.5,
    reviews: 41,
    description:
      'A lightweight bomber in soft-sheen satin with ribbed trims and a utility sleeve pocket. The perfect transitional layer.',
    details: ['Recycled satin shell', 'Ribbed collar & cuffs', 'Two-way zip', 'Machine wash'],
  },
  {
    id: 'w-013',
    slug: 'trail-graphic-tee',
    name: 'Trail Graphic Tee',
    category: 'women',
    subcategory: 'tops',
    price: 2999,
    image: '1554568218-0f1715e72254',
    colors: [COLORS.white],
    sizes: APPAREL_SIZES,
    bestseller: true,
    rating: 4.4,
    reviews: 158,
    description:
      'A boxy, heavyweight cotton tee with a vintage-inspired mountain print. Garment-washed for a broken-in feel from day one.',
    details: ['100% organic cotton', 'Boxy fit', 'Garment washed', 'Machine wash'],
  },

  // ─────────────── MEN ───────────────
  {
    id: 'm-001',
    slug: 'essential-cotton-tee-white',
    name: 'Essential Cotton Tee',
    category: 'men',
    subcategory: 'tops',
    price: 2499,
    image: '1521572163474-6864f9cf17ab',
    gallery: [{ x: 0.5, y: 0.2, z: 1.6 }, { x: 0.3, y: 0.55, z: 1.5 }],
    colors: [COLORS.white, COLORS.black, COLORS.grey],
    sizes: APPAREL_SIZES,
    badge: 'Bestseller',
    bestseller: true,
    rating: 4.8,
    reviews: 612,
    description:
      'The perfect white tee. Cut from dense Supima® cotton with a clean crew neck and a tailored-yet-relaxed fit that holds its shape.',
    details: ['100% Supima® cotton', 'Regular fit', '220 gsm', 'Machine wash'],
  },
  {
    id: 'm-002',
    slug: 'black-leather-biker-jacket',
    name: 'Black Leather Biker Jacket',
    category: 'men',
    subcategory: 'outerwear',
    price: 29699,
    image: '1551028719-00167b16eac5',
    colors: [COLORS.black],
    sizes: APPAREL_SIZES,
    badge: 'Bestseller',
    bestseller: true,
    trending: true,
    rating: 4.9,
    reviews: 204,
    description:
      'An icon, refined. Supple lambskin leather, asymmetric zip, snap-down lapels and belted hem — built to soften and age beautifully.',
    details: ['100% lambskin leather', 'Quilted lining', 'Silver-tone hardware', 'Specialist leather clean'],
  },
  {
    id: 'm-003',
    slug: 'navy-slim-fit-suit',
    name: 'Navy Slim-Fit Suit',
    category: 'men',
    subcategory: 'tailoring',
    price: 33899,
    image: '1617137968427-85924c800a22',
    colors: [COLORS.navy],
    sizes: ['44', '46', '48', '50', '52', '54'],
    badge: 'New',
    isNew: true,
    trending: true,
    rating: 4.7,
    reviews: 88,
    description:
      'A sharp two-piece in Italian stretch wool. Notch lapels, a slim tapered trouser and half-canvas construction for a clean drape.',
    details: ['98% wool, 2% elastane', 'Half-canvas jacket', 'Slim fit', 'Dry clean only'],
  },
  {
    id: 'm-004',
    slug: 'cognac-leather-jacket',
    name: 'Cognac Leather Jacket',
    category: 'men',
    subcategory: 'outerwear',
    price: 32199,
    compareAtPrice: 38999,
    image: '1487222477894-8943e31ef7b2',
    colors: [COLORS.cognac],
    sizes: APPAREL_SIZES,
    badge: 'Sale',
    trending: true,
    rating: 4.8,
    reviews: 76,
    description:
      'Rich cognac nappa leather cut into a modern biker with a sculpted collar and diagonal zips. Warmth with an edge.',
    details: ['100% nappa leather', 'Cotton twill lining', 'Antique brass hardware', 'Specialist leather clean'],
  },
  {
    id: 'm-005',
    slug: 'crisp-poplin-shirt',
    name: 'Crisp Poplin Shirt',
    category: 'men',
    subcategory: 'shirts',
    price: 6699,
    image: '1603252109303-2751441dd157',
    colors: [COLORS.white, COLORS.sky],
    sizes: APPAREL_SIZES,
    bestseller: true,
    rating: 4.7,
    reviews: 298,
    description:
      'A wardrobe cornerstone in fine two-fold cotton poplin. Cutaway collar, mother-of-pearl buttons and a tailored silhouette.',
    details: ['100% two-fold cotton', 'Cutaway collar', 'Mother-of-pearl buttons', 'Machine wash'],
  },
  {
    id: 'm-006',
    slug: 'chambray-dot-shirt',
    name: 'Chambray Dot Shirt',
    category: 'men',
    subcategory: 'shirts',
    price: 5899,
    image: '1596755094514-f87e34085b2c',
    colors: [COLORS.sky],
    sizes: APPAREL_SIZES,
    isNew: true,
    rating: 4.5,
    reviews: 54,
    description:
      'Soft-washed chambray with a subtle woven dot. A relaxed point-collar shirt that works tucked or loose.',
    details: ['100% cotton chambray', 'Point collar', 'Relaxed fit', 'Machine wash'],
  },
  {
    id: 'm-007',
    slug: 'raw-indigo-straight-jeans',
    name: 'Raw Indigo Straight Jeans',
    category: 'men',
    subcategory: 'denim',
    price: 8399,
    image: '1624378439575-d8705ad7ae80',
    colors: [COLORS.indigo, COLORS.black],
    sizes: ['28', '30', '32', '34', '36', '38'],
    badge: 'Bestseller',
    bestseller: true,
    rating: 4.6,
    reviews: 421,
    description:
      'A classic straight leg in 13.5oz raw Japanese denim. Fades to your own shape — the more you wear them, the better they get.',
    details: ['100% cotton selvedge denim', 'Straight leg', 'Button fly', 'Wash sparingly'],
  },
  {
    id: 'm-008',
    slug: 'heavyweight-black-tee',
    name: 'Heavyweight Logo Tee',
    category: 'men',
    subcategory: 'tops',
    price: 2999,
    image: '1618354691373-d851c5c3a990',
    gallery: [{ x: 0.55, y: 0.35, z: 1.6 }, { x: 0.6, y: 0.4, z: 2.8 }],
    colors: [COLORS.black, COLORS.white],
    sizes: APPAREL_SIZES,
    isNew: true,
    rating: 4.5,
    reviews: 97,
    description:
      'A boxy heavyweight tee with a small embroidered chest crest. Dense 260 gsm jersey that keeps its structure wash after wash.',
    details: ['100% organic cotton', '260 gsm', 'Boxy fit', 'Machine wash'],
  },
  {
    id: 'm-009',
    slug: 'suede-trucker-jacket',
    name: 'Suede Trucker Jacket',
    category: 'men',
    subcategory: 'outerwear',
    price: 24599,
    image: '1617114919297-3c8ddb01f599',
    colors: [COLORS.camel, COLORS.cognac],
    sizes: APPAREL_SIZES,
    badge: 'New',
    isNew: true,
    trending: true,
    rating: 4.8,
    reviews: 45,
    description:
      'Buttery goat suede shaped into a clean trucker silhouette. Chest flap pockets and tonal buttons for understated luxury.',
    details: ['100% goat suede', 'Cupro lining', 'Regular fit', 'Specialist suede clean'],
  },
  {
    id: 'm-010',
    slug: 'utility-field-jacket',
    name: 'Utility Field Jacket',
    category: 'unisex',
    subcategory: 'outerwear',
    price: 14399,
    compareAtPrice: 18599,
    image: '1488161628813-04466f872be2',
    gallery: [{ x: 0.47, y: 0.55, z: 2.2 }, { x: 0.5, y: 0.75, z: 2.6 }],
    colors: [COLORS.khaki, COLORS.black],
    sizes: APPAREL_SIZES,
    badge: 'Sale',
    rating: 4.6,
    reviews: 83,
    description:
      'A rugged four-pocket field jacket in waxed cotton canvas. Corduroy collar, storm cuffs and a weatherproof finish.',
    details: ['100% waxed cotton', 'Corduroy collar', 'Four utility pockets', 'Wipe clean'],
  },

  // ─────────────── WOMEN (Phase 2 additions) ───────────────
  {
    id: 'w-014',
    slug: 'striped-wide-leg-trousers',
    name: 'Striped Wide-Leg Trousers',
    category: 'women',
    subcategory: 'trousers',
    price: 7599,
    image: '1509631179647-0177331693ae',
    gallery: [{ x: 0.5, y: 0.35, z: 1.8 }, { x: 0.5, y: 0.7, z: 2.2 }],
    colors: [COLORS.black, COLORS.navy],
    sizes: APPAREL_SIZES,
    isNew: true,
    trending: true,
    rating: 4.6,
    reviews: 52,
    description:
      'High-waisted palazzo trousers in fluid pinstripe crepe. Pressed front pleats and a floor-skimming wide leg elongate the silhouette.',
    details: ['Recycled polyester crepe', 'High waist, front pleats', 'Side zip fastening', 'Machine wash cold'],
  },

  // ─────────────── UNISEX ───────────────
  {
    id: 'u-001',
    slug: 'sunshine-fleece-tracksuit',
    name: 'Sunshine Fleece Tracksuit',
    category: 'unisex',
    subcategory: 'sets',
    price: 10099,
    compareAtPrice: 12699,
    image: '1515886657613-9f3515b0c78f',
    gallery: [{ x: 0.5, y: 0.3, z: 1.9 }, { x: 0.5, y: 0.65, z: 2 }],
    colors: [COLORS.marigold, COLORS.sand, COLORS.black],
    sizes: APPAREL_SIZES,
    isNew: true,
    trending: true,
    rating: 4.7,
    reviews: 88,
    description:
      'A cropped hoodie and relaxed jogger in brushed-back organic fleece. Sold as a set — wear together for impact or break them up.',
    details: ['100% organic cotton fleece', 'Hoodie + jogger set', 'Relaxed fit', 'Machine wash'],
  },
  {
    id: 'u-002',
    slug: 'garment-dyed-pocket-tee',
    name: 'Garment-Dyed Pocket Tee',
    category: 'unisex',
    subcategory: 'tops',
    price: 3299,
    image: '1523381210434-271e8be1f52b',
    gallery: [{ x: 0.5, y: 0.22, z: 1.8 }, { x: 0.2, y: 0.75, z: 2.2 }],
    colors: [COLORS.sage, COLORS.black, COLORS.white],
    sizes: APPAREL_SIZES,
    badge: 'Bestseller',
    bestseller: true,
    rating: 4.8,
    reviews: 274,
    description:
      'Heavyweight jersey dyed after construction for rich, lived-in colour. A boxy cut with a patch chest pocket — the tee everyone can share.',
    details: ['100% organic cotton', '240 gsm', 'Garment dyed', 'Machine wash'],
  },
  {
    id: 'u-004',
    slug: 'peace-graphic-tee',
    name: 'Peace Graphic Tee',
    category: 'unisex',
    subcategory: 'tops',
    price: 3299,
    image: '1503342217505-b0a15ec3261c',
    gallery: [{ x: 0.5, y: 0.45, z: 2 }, { x: 0.5, y: 0.25, z: 1.8 }],
    colors: [COLORS.black, COLORS.white],
    sizes: APPAREL_SIZES,
    isNew: true,
    rating: 4.4,
    reviews: 39,
    description:
      'A soft, slightly cropped tee with a screen-printed skeleton peace sign. Washed for a vintage hand-feel.',
    details: ['100% cotton', 'Screen-printed graphic', 'Relaxed fit', 'Machine wash inside out'],
  },

  // ─────────────── ACCESSORIES ───────────────
  {
    id: 'a-001',
    slug: 'rosso-top-handle-bag',
    name: 'Rosso Top-Handle Bag',
    category: 'accessories',
    subcategory: 'bags',
    price: 25399,
    image: '1584917865442-de89df76afd3',
    gallery: [{ x: 0.5, y: 0.45, z: 1.4 }, { x: 0.25, y: 0.62, z: 2.6 }],
    colors: [COLORS.scarlet, COLORS.black],
    sizes: ['One Size'],
    badge: 'Bestseller',
    bestseller: true,
    trending: true,
    rating: 4.9,
    reviews: 132,
    description:
      'A structured top-handle bag in smooth calf leather with a polished turn-lock closure and detachable shoulder strap.',
    details: ['100% calf leather', 'Detachable strap', 'Suede-lined interior', '24 × 18 × 10 cm'],
  },
  {
    id: 'a-002',
    slug: 'wicker-frame-handbag',
    name: 'Wicker Frame Handbag',
    category: 'accessories',
    subcategory: 'bags',
    price: 15199,
    image: '1590874103328-eac38a683ce7',
    colors: [COLORS.natural],
    sizes: ['One Size'],
    badge: 'New',
    isNew: true,
    rating: 4.7,
    reviews: 29,
    description:
      'Hand-woven rattan meets tan leather trims in a sculptural frame bag. Summer-ready, with a magnetic flap closure.',
    details: ['Hand-woven rattan', 'Leather trims', 'Cotton lining', '22 × 20 × 12 cm'],
  },
  {
    id: 'a-003',
    slug: 'gold-round-sunglasses',
    name: 'Gold Round Sunglasses',
    category: 'accessories',
    subcategory: 'eyewear',
    price: 10999,
    image: '1511499767150-a48a237f0083',
    colors: [COLORS.gold],
    sizes: ['One Size'],
    trending: true,
    rating: 4.6,
    reviews: 71,
    description:
      'Featherweight titanium frames in a timeless round shape with polarised bottle-green lenses and 100% UV protection.',
    details: ['Titanium frame', 'Polarised lenses', 'UV400 protection', 'Includes leather case'],
  },
  {
    id: 'a-004',
    slug: 'sculpted-runner-sneaker',
    name: 'Sculpted Runner Sneaker',
    category: 'accessories',
    subcategory: 'shoes',
    price: 13499,
    compareAtPrice: 16899,
    image: '1560769629-975ec94e6a86',
    colors: [COLORS.ivory],
    sizes: SHOE_SIZES,
    badge: 'Sale',
    trending: true,
    rating: 4.5,
    reviews: 118,
    description:
      'A chunky, sculpted runner with layered suede and mesh panels in a pastel palette. Cushioned for all-day comfort.',
    details: ['Suede & mesh upper', 'EVA cushioned sole', 'Removable insole', 'Spot clean'],
  },
  {
    id: 'a-005',
    slug: 'minimal-leather-sneaker',
    name: 'Minimal Leather Sneaker',
    category: 'accessories',
    subcategory: 'shoes',
    price: 11799,
    image: '1544441893-675973e31985',
    colors: [COLORS.white],
    sizes: SHOE_SIZES,
    bestseller: true,
    rating: 4.8,
    reviews: 356,
    description:
      'Clean, low-profile sneakers in full-grain Italian leather on a stitched rubber cupsole. The everyday shoe, perfected.',
    details: ['Full-grain leather', 'Stitched cupsole', 'Leather lining', 'Made in Portugal'],
  },
]


/* ─────────────── Enrichment ─────────────── */

/** Small deterministic hash so generated sample data is stable between reloads. */
const hash = (str) => {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Stock per size: some sizes sold out, some low, most healthy. */
const buildStock = (product) => {
  const stock = {}
  product.sizes.forEach((size) => {
    const n = hash(`${product.id}:${size}`) % 14
    stock[size] = n < 2 ? 0 : n
  })
  if (Object.values(stock).every((n) => n === 0)) stock[product.sizes[0]] = 6
  return stock
}

/** "Date added" — new arrivals are recent, everything else is older stock. */
const buildAddedAt = (product, index) => {
  const daysAgo = product.isNew ? 2 + (index % 12) : 40 + ((index * 7) % 120)
  const date = new Date(Date.UTC(2026, 10, 27))
  date.setUTCDate(date.getUTCDate() - daysAgo)
  return date.toISOString().slice(0, 10)
}

/** Gallery views: the full photograph plus focal-point detail crops. */
const DEFAULT_VIEWS = [
  { x: 0.5, y: 0.4, z: 1.8 },
  { x: 0.5, y: 0.7, z: 2.4 },
]
const VIEW_LABELS = ['Front', 'Detail', 'Close-up', 'Texture']

const buildGallery = (product) => {
  const views = [null, ...(product.gallery ?? DEFAULT_VIEWS)]
  return views.map((view, i) => ({
    key: `${product.id}-${i}`,
    label: VIEW_LABELS[i] ?? `View ${i + 1}`,
    src: (width, height) => unsplashGalleryView(product.image, view, width, height),
  }))
}

/**
 * Built-in sample catalogue. Used as an offline fallback when the API is
 * unreachable — live data comes from the backend via CatalogProvider.
 */
export const sampleProducts = catalogue.map((product, index) => {
  const stock = buildStock(product)
  return {
    ...product,
    discount: product.compareAtPrice
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0,
    stock,
    totalStock: Object.values(stock).reduce((a, b) => a + b, 0),
    addedAt: buildAddedAt(product, index),
    images: buildGallery(product),
  }
})
