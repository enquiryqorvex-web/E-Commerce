/**
 * Sample customer reviews, generated deterministically per product so they
 * stay the same between reloads. Replaced by the reviews API in a later phase.
 */

const AUTHORS = [
  ['Amelia R.', 'London'],
  ['Sofia M.', 'Milan'],
  ['James T.', 'New York'],
  ['Priya K.', 'Mumbai'],
  ['Lucas B.', 'Paris'],
  ['Hannah W.', 'Sydney'],
  ['Noah C.', 'Toronto'],
  ['Isabella G.', 'Madrid'],
  ['Ethan L.', 'Chicago'],
  ['Mia S.', 'Berlin'],
  ['Oliver P.', 'Dublin'],
  ['Aisha N.', 'Dubai'],
  ['Daniel F.', 'Austin'],
  ['Chloe D.', 'Copenhagen'],
]

const POSITIVE = [
  ['Worth every penny', 'The quality is exceptional — the fabric feels far more expensive than the price. I have already had so many compliments.'],
  ['My new favourite', 'Beautifully made and the fit is spot on. I wore it straight out of the box and it has become my go-to piece.'],
  ['Elegant and comfortable', 'Rare to find something this polished that is also comfortable enough to wear all day. Highly recommend.'],
  ['Exactly as pictured', 'The colour is true to the photos and the finishing is lovely. Packaging felt really premium too.'],
  ['Timeless piece', 'Classic, well cut and clearly built to last. I can see myself wearing this for years.'],
  ['Stunning in person', 'Photos do not do it justice. The drape and detailing are gorgeous — it looks even better on.'],
  ['Great fit', 'I took my usual size and it fits perfectly. Delivery was quick and the returns process looked easy, but I am keeping it!'],
]

const MIXED = [
  ['Lovely, runs slightly large', 'Really beautiful quality, but I would size down — it comes up a little roomy on the shoulders.'],
  ['Good, not perfect', 'Gorgeous design and fabric. The length was a touch longer than I expected, so I had it taken up.'],
  ['Nice but delicate', 'Looks fantastic, though it needs careful handling. Follow the care label and it will be fine.'],
]

const FITS = ['True to size', 'True to size', 'True to size', 'Runs small', 'Runs large']

const hash = (str) => {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Up to `count` sample reviews for a product, newest first. */
export const getSampleReviews = (product, count = 6) => {
  const seed = hash(product.id)
  const n = Math.min(count, product.reviews)

  return Array.from({ length: n }, (_, i) => {
    const h = hash(`${product.id}:${i}`)
    // Mostly 5s and 4s, skewed by the product's overall rating
    const roll = h % 100
    const highShare = Math.round((product.rating - 4) * 100)
    const rating = roll < highShare ? 5 : roll < 92 ? 4 : 3
    const pool = rating >= 4 ? POSITIVE : MIXED
    const [title, body] = pool[(seed + i * 3) % pool.length]
    const [author, location] = AUTHORS[(seed + i * 5) % AUTHORS.length]
    const date = new Date(Date.UTC(2026, 10, 26))
    date.setUTCDate(date.getUTCDate() - (i * 9 + (h % 7)))

    return {
      id: `${product.id}-r${i}`,
      author,
      location,
      rating,
      title,
      body,
      size: product.sizes[h % product.sizes.length],
      fit: product.sizes.length > 1 ? FITS[h % FITS.length] : null,
      verified: h % 5 !== 0,
      date: date.toISOString().slice(0, 10),
      helpful: h % 24,
    }
  })
}

/**
 * Star-rating distribution (5 → 1) that sums to `total` and matches `average`.
 */
export const getRatingBreakdown = (average, total) => {
  const five = Math.max(0, Math.min(1, average - 4)) * 0.85 + 0.1
  const shares = { 5: five, 4: 0.88 - five, 3: 0.07, 2: 0.03, 1: 0.02 }
  const counts = Object.fromEntries(
    Object.entries(shares).map(([star, share]) => [star, Math.round(Math.max(0, share) * total)]),
  )
  const drift = total - Object.values(counts).reduce((a, b) => a + b, 0)
  counts[5] += drift
  return counts
}
