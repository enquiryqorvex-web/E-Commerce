import { editorial } from './images'

export const announcements = [
  'Complimentary shipping on orders over ₹10,000',
  'New season — The Winter Edit is here',
  'Free returns within 30 days',
]

/** Main navigation. `mega` adds a dropdown panel on desktop. */
export const mainNav = [
  { label: 'New In', to: '/shop/new' },
  {
    label: 'Women',
    to: '/shop/women',
    mega: {
      image: editorial.milanCoat,
      imageLabel: 'The Winter Coat Edit',
      columns: [
        {
          title: 'Clothing',
          links: [
            { label: 'Dresses', to: '/shop/women?type=dresses' },
            { label: 'Outerwear', to: '/shop/women?type=outerwear' },
            { label: 'Knitwear', to: '/shop/women?type=knitwear' },
            { label: 'Tops', to: '/shop/women?type=tops' },
            { label: 'Trousers', to: '/shop/women?type=trousers' },
          ],
        },
        {
          title: 'Discover',
          links: [
            { label: 'New Arrivals', to: '/shop/new' },
            { label: 'Best Sellers', to: '/shop/bestsellers' },
            { label: 'Trending Now', to: '/shop/trending' },
            { label: 'Shop All Women', to: '/shop/women' },
            { label: 'Unisex', to: '/shop/unisex' },
          ],
        },
      ],
    },
  },
  {
    label: 'Men',
    to: '/shop/men',
    mega: {
      image: editorial.tailoring,
      imageLabel: 'Modern Tailoring',
      columns: [
        {
          title: 'Clothing',
          links: [
            { label: 'Outerwear', to: '/shop/men?type=outerwear' },
            { label: 'Tailoring', to: '/shop/men?type=tailoring' },
            { label: 'Shirts', to: '/shop/men?type=shirts' },
            { label: 'T-Shirts', to: '/shop/men?type=tops' },
            { label: 'Denim', to: '/shop/men?type=denim' },
          ],
        },
        {
          title: 'Discover',
          links: [
            { label: 'New Arrivals', to: '/shop/new' },
            { label: 'Best Sellers', to: '/shop/bestsellers' },
            { label: 'Trending Now', to: '/shop/trending' },
            { label: 'Shop All Men', to: '/shop/men' },
            { label: 'Unisex', to: '/shop/unisex' },
          ],
        },
      ],
    },
  },
  { label: 'Unisex', to: '/shop/unisex' },
  { label: 'Accessories', to: '/shop/accessories' },
  { label: 'Collections', to: '/collections', wideOnly: true },
  { label: 'Sale', to: '/shop/sale', accent: true },
]

/** Featured collections shown on the homepage and /collections. */
export const collections = [
  {
    id: 'women',
    title: 'Women',
    subtitle: 'Fluid silhouettes, refined tailoring',
    image: editorial.milanCoat,
    to: '/shop/women',
  },
  {
    id: 'men',
    title: 'Men',
    subtitle: 'Modern classics, sharply cut',
    image: editorial.tailoring,
    to: '/shop/men',
  },
  {
    id: 'accessories',
    title: 'Accessories',
    subtitle: 'The finishing touch',
    image: '1590874103328-eac38a683ce7',
    to: '/shop/accessories',
  },
  {
    id: 'knit-edit',
    title: 'The Knit Edit',
    subtitle: 'Soft textures in quiet neutrals',
    image: editorial.neutralKnits,
    to: '/shop/women?type=knitwear',
  },
]

/** Shop page headings per category route. */
export const categoryMeta = {
  all: { title: 'Shop All', eyebrow: 'The full collection', intro: 'Every piece, every department — refine by size, colour, price and more.', image: editorial.flatlay },
  new: { title: 'New Arrivals', eyebrow: 'Just landed', intro: 'Fresh from the atelier. The latest pieces, added weekly.', image: editorial.essentials },
  women: { title: "Women's Collection", eyebrow: 'Women', intro: 'Fluid silhouettes, sculpted tailoring and pieces made to be lived in.', image: editorial.heroWomen },
  men: { title: "Men's Collection", eyebrow: 'Men', intro: 'Modern classics with a sharp edge — from tailoring to everyday essentials.', image: editorial.heroMen },
  unisex: { title: 'Unisex Collection', eyebrow: 'For everyone', intro: 'Relaxed, genderless essentials designed to be shared and worn your way.', image: editorial.neutralKnits },
  accessories: { title: 'Accessories', eyebrow: 'Finishing touches', intro: 'Bags, eyewear and footwear to finish every look.', image: editorial.accessories },
  sale: { title: 'Sale', eyebrow: 'Limited time', intro: 'Selected styles, now at exceptional prices. While stocks last.', image: editorial.winterRacks },
  trending: { title: 'Trending Now', eyebrow: 'Most wanted', intro: 'The pieces everyone is talking about this season.', image: editorial.menStreet },
  bestsellers: { title: 'Best Sellers', eyebrow: 'Loved by you', intro: 'Our most-loved pieces, chosen by you.', image: editorial.milanCoat },
}

export const footerColumns = [
  {
    title: 'Shop',
    links: [
      { label: 'Shop All', to: '/shop/all' },
      { label: 'New Arrivals', to: '/shop/new' },
      { label: 'Trending', to: '/shop/trending' },
      { label: 'Women', to: '/shop/women' },
      { label: 'Men', to: '/shop/men' },
      { label: 'Unisex', to: '/shop/unisex' },
      { label: 'Accessories', to: '/shop/accessories' },
      { label: 'Sale', to: '/shop/sale' },
    ],
  },
  {
    title: 'Customer Care',
    links: [
      { label: 'Contact Us', to: '/pages/contact' },
      { label: 'Shipping', to: '/pages/shipping' },
      { label: 'Returns & Exchanges', to: '/pages/returns' },
      { label: 'Size Guide', to: '/pages/size-guide' },
      { label: 'FAQ', to: '/pages/faq' },
    ],
  },
  {
    title: 'The House',
    links: [
      { label: 'About AVENZA', to: '/pages/about' },
      { label: 'Sustainability', to: '/pages/sustainability' },
      { label: 'Careers', to: '/pages/careers' },
      { label: 'Store Locator', to: '/pages/stores' },
    ],
  },
]

export const legalLinks = [
  { label: 'Privacy Policy', to: '/pages/privacy' },
  { label: 'Terms of Service', to: '/pages/terms' },
]

/** Content for the informational pages (/pages/:slug). */
export const infoPages = {
  about: {
    title: 'About AVENZA',
    eyebrow: 'The House',
    image: editorial.store,
    sections: [
      {
        body: 'AVENZA was founded on a simple belief: that beautifully made clothing should feel effortless. We design modern wardrobes for women and men — pieces that move between seasons, occasions and cities with ease.',
      },
      {
        heading: 'Design philosophy',
        body: 'Every collection begins with fabric. We work with mills in Italy, Portugal and Japan to source fibres that feel exceptional and last for years, then refine each silhouette until nothing is superfluous.',
      },
      {
        heading: 'Made with intention',
        body: 'We produce in considered quantities, partner with certified factories, and publish what our pieces are made of — so you always know exactly what you are wearing.',
      },
    ],
  },
  contact: {
    title: 'Contact Us',
    eyebrow: 'Customer Care',
    sections: [
      {
        body: 'Our client advisors are available Monday to Saturday, 9am – 7pm, and Sunday, 10am – 5pm.',
      },
      { heading: 'Email', body: 'care@avenza.example — we reply within 24 hours.' },
      { heading: 'Phone', body: '+1 (800) 555-0199' },
      { heading: 'Flagship', body: '120 Prince Street, New York, NY 10012' },
    ],
  },
  shipping: {
    title: 'Shipping',
    eyebrow: 'Customer Care',
    sections: [
      { heading: 'Standard delivery', body: '3–5 business days. Complimentary on orders over ₹10,000, otherwise ₹199.' },
      { heading: 'Express delivery', body: '1–2 business days for ₹499. Order before 2pm for same-day dispatch.' },
      { heading: 'International', body: 'We ship to over 40 countries. Duties and taxes are calculated at checkout.' },
    ],
  },
  returns: {
    title: 'Returns & Exchanges',
    eyebrow: 'Customer Care',
    sections: [
      { body: 'Returns are free within 30 days of delivery. Items must be unworn, with original tags attached.' },
      { heading: 'How to return', body: 'Start a return from your account, print the prepaid label and drop your parcel at any partner location.' },
      { heading: 'Refunds', body: 'Refunds are issued to the original payment method within 5–7 business days of us receiving your return.' },
    ],
  },
  'size-guide': {
    title: 'Size Guide',
    eyebrow: 'Customer Care',
    table: {
      head: ['Size', 'Bust (cm)', 'Waist (cm)', 'Hip (cm)'],
      rows: [
        ['XS', '80–84', '62–66', '88–92'],
        ['S', '84–88', '66–70', '92–96'],
        ['M', '88–94', '70–76', '96–102'],
        ['L', '94–100', '76–82', '102–108'],
        ['XL', '100–106', '82–88', '108–114'],
      ],
    },
    sections: [
      { body: 'Measurements refer to body size, not garment size. If you are between sizes, we recommend sizing up for a relaxed fit.' },
    ],
  },
  faq: {
    title: 'Frequently Asked Questions',
    eyebrow: 'Customer Care',
    sections: [
      { heading: 'Can I change my order?', body: 'Orders can be amended within one hour of being placed. Contact our team as soon as possible.' },
      { heading: 'Do you offer gift wrapping?', body: 'Yes — every order can be wrapped in our signature ivory box with a handwritten note.' },
      { heading: 'How do I care for my garments?', body: 'Care instructions are listed on each product page and on the label inside every piece.' },
    ],
  },
  sustainability: {
    title: 'Sustainability',
    eyebrow: 'The House',
    image: editorial.neutralKnits,
    sections: [
      { body: 'By 2028, 100% of our materials will be certified organic, recycled or responsibly sourced. Today we are at 72%.' },
      { heading: 'Fewer, better', body: 'We design for longevity and release smaller, considered collections rather than constant drops.' },
      { heading: 'Circularity', body: 'Our repair and resale programme gives every AVENZA piece a second life.' },
    ],
  },
  careers: {
    title: 'Careers',
    eyebrow: 'The House',
    sections: [
      { body: 'We are always looking for curious, creative people to join our studios, stores and offices.' },
      { heading: 'Open roles', body: 'Visual Merchandiser (New York) · Senior Product Designer (Remote) · Client Advisor (London)' },
    ],
  },
  stores: {
    title: 'Store Locator',
    eyebrow: 'The House',
    image: editorial.store,
    sections: [
      { heading: 'New York', body: '120 Prince Street, SoHo — Mon–Sat 10am–8pm, Sun 11am–6pm' },
      { heading: 'London', body: '34 Marylebone High Street — Mon–Sat 10am–7pm, Sun 12pm–6pm' },
      { heading: 'Milan', body: 'Via della Spiga 18 — Mon–Sun 10am–7:30pm' },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    eyebrow: 'Legal',
    sections: [
      { body: 'We collect only the information needed to process your orders and improve your experience. We never sell your personal data.' },
      { heading: 'Cookies', body: 'We use essential cookies to keep the site working and optional analytics cookies, which you can decline.' },
    ],
  },
  terms: {
    title: 'Terms of Service',
    eyebrow: 'Legal',
    sections: [
      { body: 'By using this website you agree to these terms. Prices and availability are subject to change without notice.' },
    ],
  },
}
