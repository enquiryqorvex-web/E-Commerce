import { Coupon } from '../models/Coupon.js'
import { Order } from '../models/Order.js'
import { ApiError } from '../utils/ApiError.js'
import { couponDiscountFor } from '../utils/pricing.js'
import { formatMoney } from '../utils/helpers.js'

/**
 * Validates a discount code for a customer and merchandise total.
 * Resolves to { coupon, discount } or throws a 400 with a customer-friendly reason.
 */
export const evaluateCoupon = async (code, { userId, itemsPrice }) => {
  const normalised = String(code ?? '').trim().toUpperCase()
  const coupon = normalised ? await Coupon.findOne({ code: normalised }) : null
  const reject = (message) => {
    throw ApiError.badRequest(message, [{ field: 'code', message }])
  }

  if (!coupon || !coupon.isActive) reject('This discount code is not valid')
  const now = new Date()
  if (coupon.startsAt && coupon.startsAt > now) reject('This discount code is not active yet')
  if (coupon.expiresAt && coupon.expiresAt <= now) reject('This discount code has expired')
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) reject('This discount code has reached its usage limit')
  if (itemsPrice < coupon.minSubtotal) {
    reject(`Spend ${formatMoney(coupon.minSubtotal)} or more to use ${coupon.code}`)
  }

  const activeOrders = { user: userId, status: { $ne: 'cancelled' } }
  if (coupon.firstOrderOnly && (await Order.exists(activeOrders))) {
    reject(`${coupon.code} is only valid on your first order`)
  }
  if (coupon.perUserLimit > 0) {
    const uses = await Order.countDocuments({ ...activeOrders, couponCode: coupon.code })
    if (uses >= coupon.perUserLimit) reject(`You have already used ${coupon.code}`)
  }

  return { coupon, discount: couponDiscountFor(coupon, itemsPrice) }
}

/** Same as evaluateCoupon, but returns { coupon: null, error } instead of throwing. */
export const tryEvaluateCoupon = async (code, ctx) => {
  if (!code) return { coupon: null, discount: 0, error: null }
  try {
    return { ...(await evaluateCoupon(code, ctx)), error: null }
  } catch (err) {
    return { coupon: null, discount: 0, error: err.message }
  }
}

/** Atomically counts a redemption; false if the usage limit was hit concurrently. */
export const redeemCoupon = async (coupon) => {
  const filter = { _id: coupon._id, isActive: true }
  if (coupon.usageLimit > 0) filter.usedCount = { $lt: coupon.usageLimit }
  const result = await Coupon.updateOne(filter, { $inc: { usedCount: 1 } })
  return result.modifiedCount === 1
}

export const releaseCoupon = (code) =>
  code ? Coupon.updateOne({ code, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }) : null

/** Public description of a coupon for the storefront. */
export const describeCoupon = (coupon) =>
  coupon.description ||
  (coupon.type === 'percent' ? `${coupon.value}% off` : `${formatMoney(coupon.value)} off`)
