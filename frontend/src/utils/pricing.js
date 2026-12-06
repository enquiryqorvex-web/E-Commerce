/**
 * Display-only pricing for GUEST bags (kept in localStorage). Mirrors the
 * server rules in backend/src/utils/pricing.js. For signed-in customers the
 * bag summary comes from the API, and every order is priced by the server.
 */
export const FREE_SHIPPING_THRESHOLD = 10000

export const SHIPPING_OPTIONS = [
  { id: 'standard', label: 'Standard delivery', eta: '3–5 business days', price: (m) => (m >= FREE_SHIPPING_THRESHOLD ? 0 : 199) },
  { id: 'express', label: 'Express delivery', eta: '1–2 business days', price: () => 499 },
]

const round = (n) => Math.round(n * 100) / 100

/** lines: [{ product, quantity }] with storefront products (price = what you pay, compareAtPrice = regular). */
export const summarizeGuestBag = (lines) => {
  const itemCount = lines.reduce((s, l) => s + l.quantity, 0)
  const subtotal = round(lines.reduce((s, l) => s + (l.product.compareAtPrice ?? l.product.price) * l.quantity, 0))
  const itemsPrice = round(lines.reduce((s, l) => s + l.product.price * l.quantity, 0))
  const shippingOptions = SHIPPING_OPTIONS.map((o) => ({ id: o.id, label: o.label, eta: o.eta, price: itemCount ? o.price(itemsPrice) : 0 }))
  const issues = lines
    .filter((l) => l.quantity > (l.product.stock?.[l.size] ?? 0))
    .map((l) => ({ itemId: l.key, message: `Only ${l.product.stock?.[l.size] ?? 0} of ${l.product.name} in size ${l.size} left` }))

  return {
    itemCount,
    subtotal,
    saleDiscount: round(subtotal - itemsPrice),
    itemsPrice,
    couponDiscount: 0,
    discountTotal: round(subtotal - itemsPrice),
    coupon: null,
    shippingMethod: 'standard',
    shippingPrice: shippingOptions[0].price,
    shippingOptions,
    totalPrice: round(itemsPrice + shippingOptions[0].price),
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    issues,
    canCheckout: itemCount > 0 && issues.length === 0,
  }
}
