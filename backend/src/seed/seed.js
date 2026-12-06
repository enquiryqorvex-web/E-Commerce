/**
 * Seeds the database with the AVENZA catalogue.
 *
 *   npm run seed            → replace categories, products & reviews; upsert the admin
 *   npm run seed:destroy    → remove categories, products & reviews
 *
 * Discount codes are upserted (their usage counts are kept).
 * Users, carts, wishlists and orders are never deleted.
 * Refuses to run against NODE_ENV=production unless --force is passed.
 */
import { readFileSync } from 'node:fs'
import { config } from '../config/env.js'
import { connectDB, disconnectDB } from '../config/db.js'
import { Category } from '../models/Category.js'
import { Product } from '../models/Product.js'
import { Review } from '../models/Review.js'
import { Coupon } from '../models/Coupon.js'
import { ensureAdmin, migrateRoles } from './admin.js'

const args = new Set(process.argv.slice(2))
const products = JSON.parse(readFileSync(new URL('./products.json', import.meta.url), 'utf8'))

const CATEGORIES = [
  { name: 'Women', slug: 'women', sortOrder: 1, description: 'Fluid silhouettes, sculpted tailoring and pieces made to be lived in.', image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b' },
  { name: 'Men', slug: 'men', sortOrder: 2, description: 'Modern classics with a sharp edge — from tailoring to everyday essentials.', image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf' },
  { name: 'Unisex', slug: 'unisex', sortOrder: 3, description: 'Relaxed, genderless essentials designed to be shared and worn your way.', image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f' },
  { name: 'Accessories', slug: 'accessories', sortOrder: 4, description: 'Bags, eyewear and footwear to finish every look.', image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7' },
]

/** Discount codes (WELCOME10 is promised in the newsletter sign-up). */
const COUPONS = [
  { code: 'WELCOME10', description: '10% off your first order', type: 'percent', value: 10, firstOrderOnly: true, perUserLimit: 1 },
  { code: 'AVENZA20', description: '20% off orders over ₹20,000 (up to ₹8,000)', type: 'percent', value: 20, minSubtotal: 20000, maxDiscount: 8000, perUserLimit: 0 },
  { code: 'SAVE15', description: '₹1,500 off orders over ₹10,000', type: 'fixed', value: 1500, minSubtotal: 10000, perUserLimit: 0 },
]

/* ─────────────── Sample reviews ─────────────── */

const AUTHORS = [
  ['Amelia R.', 'London'], ['Sofia M.', 'Milan'], ['James T.', 'New York'], ['Priya K.', 'Mumbai'],
  ['Lucas B.', 'Paris'], ['Hannah W.', 'Sydney'], ['Noah C.', 'Toronto'], ['Isabella G.', 'Madrid'],
  ['Ethan L.', 'Chicago'], ['Mia S.', 'Berlin'], ['Oliver P.', 'Dublin'], ['Aisha N.', 'Dubai'],
  ['Daniel F.', 'Austin'], ['Chloe D.', 'Copenhagen'], ['Ava H.', 'Stockholm'], ['Leo V.', 'Amsterdam'],
]
const TEXT = {
  5: [
    ['Worth every penny', 'The quality is exceptional — the fabric feels far more expensive than the price. I have already had so many compliments.'],
    ['My new favourite', 'Beautifully made and the fit is spot on. I wore it straight out of the box and it has become my go-to piece.'],
    ['Timeless piece', 'Classic, well cut and clearly built to last. I can see myself wearing this for years.'],
    ['Stunning in person', 'Photos do not do it justice. The drape and detailing are gorgeous — it looks even better on.'],
  ],
  4: [
    ['Elegant and comfortable', 'Rare to find something this polished that is also comfortable enough to wear all day. Highly recommend.'],
    ['Exactly as pictured', 'The colour is true to the photos and the finishing is lovely. Packaging felt really premium too.'],
    ['Great fit', 'I took my usual size and it fits well. Delivery was quick and the returns process looked easy.'],
  ],
  3: [
    ['Lovely, runs slightly large', 'Really beautiful quality, but I would size down — it comes up a little roomy on the shoulders.'],
    ['Good, not perfect', 'Gorgeous design and fabric. The length was a touch longer than I expected, so I had it taken up.'],
  ],
  2: [['Not quite for me', 'The material is nice but the cut did not suit me. Returned it without any hassle though.']],
  1: [['Disappointed', 'Arrived later than expected and the colour was different from what I hoped. Customer service were helpful.']],
}
const FITS = ['True to size', 'True to size', 'True to size', 'Runs small', 'Runs large']

/** Deterministic PRNG so the seed is reproducible. */
const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Star counts for `n` reviews whose mean is as close as possible to `avg`. */
const distribution = (avg, n) => {
  for (const [s3, s2, s1] of [[0.05, 0.02, 0.01], [0.02, 0.01, 0], [0.02, 0, 0], [0, 0, 0]]) {
    const low = { 3: Math.round(n * s3), 2: Math.round(n * s2), 1: Math.round(n * s1) }
    const rest = n - low[3] - low[2] - low[1]
    const target = avg * n - (3 * low[3] + 2 * low[2] + low[1])
    const fives = Math.round(target - 4 * rest)
    if (fives >= 0 && fives <= rest) return { 5: fives, 4: rest - fives, ...low }
  }
  return { 5: n, 4: 0, 3: 0, 2: 0, 1: 0 }
}

const buildReviews = (product, seedJson, index) => {
  const random = rng(index + 1)
  const counts = distribution(seedJson.rating, seedJson.reviewCount)
  const ratings = Object.entries(counts).flatMap(([star, c]) => Array(c).fill(Number(star)))
  const now = Date.UTC(2026, 10, 26)

  return ratings.map((rating, i) => {
    const [title, comment] = TEXT[rating][Math.floor(random() * TEXT[rating].length)]
    const [name, location] = AUTHORS[Math.floor(random() * AUTHORS.length)]
    const created = new Date(now - Math.floor(random() * 300) * 86400000 - i * 3600000)
    return {
      product: product._id,
      user: null,
      name,
      location,
      rating,
      title,
      comment,
      size: product.sizes[Math.floor(random() * product.sizes.length)],
      fit: product.sizes.length > 1 ? FITS[Math.floor(random() * FITS.length)] : '',
      verifiedPurchase: random() > 0.2,
      helpful: Math.floor(random() * 24),
      createdAt: created,
      updatedAt: created,
    }
  })
}

/* ─────────────── Run ─────────────── */

const destroy = async () => {
  await Promise.all([Review.deleteMany({}), Product.deleteMany({}), Category.deleteMany({})])
  console.log('✓ Removed categories, products and reviews')
}

const seed = async () => {
  await destroy()

  const categories = await Category.insertMany(CATEGORIES)
  const categoryId = Object.fromEntries(categories.map((c) => [c.slug, c._id]))
  console.log(`✓ ${categories.length} categories`)

  // Validate each product through the model (runs hooks), keeping the original "date added"
  const docs = products.map((p) => {
    const doc = new Product({ ...p, category: categoryId[p.category] })
    doc.createdAt = new Date(`${p.addedAt}T09:00:00Z`)
    doc.updatedAt = doc.createdAt
    return doc
  })
  for (const doc of docs) await doc.validate()
  await Product.insertMany(docs, { timestamps: false })
  console.log(`✓ ${docs.length} products`)

  const reviews = docs.flatMap((doc, i) => buildReviews(doc, products[i], i))
  await Review.insertMany(reviews, { timestamps: false })
  await Promise.all(docs.map((d) => Review.syncProductRating(d._id)))
  console.log(`✓ ${reviews.length} reviews (ratings recalculated)`)

  await Promise.all(
    COUPONS.map((c) =>
      Coupon.updateOne({ code: c.code }, { $set: { isActive: true, minSubtotal: 0, maxDiscount: 0, firstOrderOnly: false, ...c }, $setOnInsert: { usedCount: 0 } }, { upsert: true }),
    ),
  )
  console.log(`✓ ${COUPONS.length} discount codes (${COUPONS.map((c) => c.code).join(', ')})`)

  // Retire the pre-rebrand code
  await Coupon.updateOne({ code: 'VOGUE20' }, { $set: { isActive: false } })

  await migrateRoles()
  // Admin account — credentials come from .env only (see src/seed/admin.js)
  await ensureAdmin()
}

const main = async () => {
  if (config.isProduction && !args.has('--force')) {
    throw new Error('Refusing to seed a production database. Pass --force if you really mean it.')
  }
  await connectDB()
  if (args.has('--destroy')) await destroy()
  else await seed()
}

main()
  .catch((err) => {
    console.error('✗ Seed failed:', err.message)
    process.exitCode = 1
  })
  .finally(() => disconnectDB())
