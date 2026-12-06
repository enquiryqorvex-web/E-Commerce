/**
 * One-time migration: converts the products and discount codes already in the
 * database from US dollars to Indian rupees (STORE_CURRENCY=INR).
 *
 *   npm run migrate:inr            → preview only, nothing is written
 *   npm run migrate:inr -- --apply → converts and saves
 *
 * Prices become ≈ ×85, rounded to a "…99" retail price ($129 → ₹10,999).
 * Products already priced at ₹1,000 or more are skipped, so running it twice is safe.
 * Existing orders are left as they were placed (they keep their USD currency).
 */
import { connectDB, disconnectDB } from '../config/db.js'
import { Product } from '../models/Product.js'
import { Coupon } from '../models/Coupon.js'

const RATE = 85
const apply = process.argv.includes('--apply')

const toInr = (usd) => Math.max(99, Math.round((usd * RATE) / 100) * 100 - 1)

/** Coupons from the seed data get tidy rupee amounts; anything else is converted at the same rate. */
const COUPON_OVERRIDES = {
  AVENZA20: { minSubtotal: 20000, maxDiscount: 8000, description: '20% off orders over ₹20,000 (up to ₹8,000)' },
  SAVE15: { value: 1500, minSubtotal: 10000, description: '₹1,500 off orders over ₹10,000' },
}
const roundTo = (n, step) => Math.round(n / step) * step

await connectDB()
try {
  const products = await Product.find({ price: { $lt: 1000 } })
  console.log(`${products.length} product(s) priced in USD`)
  for (const p of products) {
    const price = toInr(p.price)
    let sale = p.discountPrice == null ? null : toInr(p.discountPrice)
    if (sale != null && sale >= price) sale = price - 100
    console.log(`  ${p.name}: $${p.price}${p.discountPrice != null ? ` (sale $${p.discountPrice})` : ''} → ₹${price}${sale != null ? ` (sale ₹${sale})` : ''}`)
    if (apply) {
      p.discountPrice = null // avoid the "sale < price" check firing between the two updates
      p.price = price
      p.discountPrice = sale
      await p.save()
    }
  }

  const coupons = await Coupon.find({ $or: [{ minSubtotal: { $gt: 0, $lt: 1000 } }, { type: 'fixed', value: { $lt: 1000 } }, { maxDiscount: { $gt: 0, $lt: 1000 } }] })
  console.log(`${coupons.length} discount code(s) with USD amounts`)
  for (const c of coupons) {
    const next = COUPON_OVERRIDES[c.code] ?? {
      ...(c.type === 'fixed' && { value: roundTo(c.value * RATE, 50) }),
      ...(c.minSubtotal > 0 && { minSubtotal: roundTo(c.minSubtotal * RATE, 500) }),
      ...(c.maxDiscount > 0 && { maxDiscount: roundTo(c.maxDiscount * RATE, 500) }),
    }
    console.log(`  ${c.code}:`, next)
    if (apply) {
      c.set(next)
      await c.save()
    }
  }

  console.log(apply ? '✓ Converted to INR' : '\nPreview only — run with --apply to save these changes.')
} finally {
  await disconnectDB()
}
