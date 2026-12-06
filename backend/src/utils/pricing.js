import { roundMoney } from './helpers.js'
import { config } from '../config/env.js'

/**
 * The single source of truth for money. Used by the cart summary, the
 * checkout quote and order creation — totals sent by clients are never used.
 */

/** Delivery charges in the store currency (STORE_CURRENCY). */
const SHIPPING_RULES = {
  USD: { freeOver: 150, standard: 8, express: 18 },
  INR: { freeOver: 10000, standard: 199, express: 499 },
}
const RULES = SHIPPING_RULES[config.currency] ?? SHIPPING_RULES.USD

export const FREE_SHIPPING_THRESHOLD = RULES.freeOver
export const MAX_QTY_PER_LINE = 10

export const SHIPPING_METHODS = {
  standard: {
    id: 'standard',
    label: 'Standard delivery',
    eta: '3–5 business days',
    // Free over the threshold (measured after discounts)
    price: (merchandise) => (merchandise >= FREE_SHIPPING_THRESHOLD ? 0 : RULES.standard),
  },
  express: {
    id: 'express',
    label: 'Express delivery',
    eta: '1–2 business days',
    price: () => RULES.express,
  },
}

/** Discount a coupon gives on a merchandise amount (never more than the amount). */
export const couponDiscountFor = (coupon, merchandise) => {
  if (!coupon || merchandise <= 0) return 0
  let discount = coupon.type === 'percent' ? (merchandise * coupon.value) / 100 : coupon.value
  if (coupon.type === 'percent' && coupon.maxDiscount > 0) discount = Math.min(discount, coupon.maxDiscount)
  return roundMoney(Math.min(discount, merchandise))
}

/**
 * Prices a set of lines.
 *   lines: [{ listPrice, unitPrice, quantity }]
 *   coupon: a validated Coupon document (or null)
 */
export const priceCart = (lines, { coupon = null, shippingMethod = 'standard' } = {}) => {
  const itemCount = lines.reduce((s, l) => s + l.quantity, 0)
  const subtotal = roundMoney(lines.reduce((s, l) => s + (l.listPrice ?? l.unitPrice) * l.quantity, 0))
  const itemsPrice = roundMoney(lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0))
  const saleDiscount = roundMoney(subtotal - itemsPrice)
  const couponDiscount = couponDiscountFor(coupon, itemsPrice)
  const merchandise = roundMoney(itemsPrice - couponDiscount)

  const shippingOptions = Object.values(SHIPPING_METHODS).map((m) => ({
    id: m.id,
    label: m.label,
    eta: m.eta,
    price: itemCount ? m.price(merchandise) : 0,
  }))
  const method = SHIPPING_METHODS[shippingMethod] ?? SHIPPING_METHODS.standard
  const shippingPrice = itemCount ? method.price(merchandise) : 0

  return {
    itemCount,
    subtotal,
    saleDiscount,
    itemsPrice,
    couponDiscount,
    discountTotal: roundMoney(saleDiscount + couponDiscount),
    shippingMethod: method.id,
    shippingPrice,
    shippingOptions,
    totalPrice: roundMoney(merchandise + shippingPrice),
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
  }
}
