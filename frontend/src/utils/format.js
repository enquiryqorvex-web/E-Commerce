const whole = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const cents = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * Formats a price: whole amounts without decimals (₹10,999), anything with paise
 * in full (₹5,780.50) so discounted totals always add up. Change locale/currency here once.
 */
export const formatPrice = (value) => {
  const rounded = Math.round(value * 100) / 100
  return Number.isInteger(rounded) ? whole.format(rounded) : cents.format(rounded)
}

export const discountPercent = (price, compareAtPrice) =>
  compareAtPrice ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100) : 0

/** "2026-11-28T…" → "November 28, 2026" */
export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

/** "Nov 28, 2026, 11:42 AM" */
export const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
