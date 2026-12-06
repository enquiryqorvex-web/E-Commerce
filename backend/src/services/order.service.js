import { Order } from '../models/Order.js'
import { Product } from '../models/Product.js'
import { releaseCoupon } from './coupon.service.js'

/** Atomically takes stock for one line. Returns false if not enough is left. */
export const reserveStock = async ({ product, size, quantity }) => {
  const result = await Product.updateOne(
    { _id: product, stock: { $elemMatch: { size, quantity: { $gte: quantity } } } },
    { $inc: { 'stock.$.quantity': -quantity } },
  )
  return result.modifiedCount === 1
}

/** Puts stock back for one line (no-op if the product was deleted). */
export const releaseStock = ({ product, size, quantity }) =>
  Product.updateOne({ _id: product, 'stock.size': size }, { $inc: { 'stock.$.quantity': quantity } })

/**
 * Order status workflow. Customers may only cancel; everything else is an admin action.
 *   pending → confirmed → processing → shipped → delivered
 *   pending / confirmed / processing → cancelled
 */
export const STATUS_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
}

export const CUSTOMER_CANCELLABLE = ['pending', 'confirmed']

/**
 * Cancels an order: restocks items, releases the coupon and records why.
 * The status change is claimed atomically first, so two concurrent cancels
 * (e.g. customer + expiry job) can never restock twice.
 * Resolves to the updated order, or null if it was no longer cancellable.
 */
export const cancelOrder = async (
  order,
  { reason = '', note = 'Order cancelled', allowedFrom = ['pending', 'confirmed', 'processing'], onlyIfUnpaid = false } = {},
) => {
  const fullNote = order.paymentStatus === 'paid' ? `${note} — a refund will be issued to the original payment method` : note
  const now = new Date()
  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, status: { $in: allowedFrom }, ...(onlyIfUnpaid ? { paymentStatus: { $ne: 'paid' } } : {}) },
    {
      $set: { status: 'cancelled', cancelledAt: now, cancelReason: reason },
      $unset: { expiresAt: 1 },
      $push: { statusHistory: { status: 'cancelled', note: fullNote, at: now } },
    },
    { returnDocument: 'after' },
  )
  if (!claimed) return null

  await Promise.all(claimed.items.map((i) => releaseStock(i)))
  if (claimed.couponCode) await releaseCoupon(claimed.couponCode)
  return claimed
}

/**
 * Cancels unpaid online-payment orders whose payment window has passed,
 * returning their reserved stock. Safe to run repeatedly.
 */
export const releaseExpiredOrders = async (now = new Date()) => {
  const expired = await Order.find({
    status: 'pending',
    paymentMethod: 'razorpay',
    paymentStatus: { $ne: 'paid' },
    expiresAt: { $lte: now },
  })
  let released = 0
  for (const order of expired) {
    const done = await cancelOrder(order, {
      reason: 'payment_timeout',
      note: 'Cancelled — payment was not completed in time',
      allowedFrom: ['pending'],
      onlyIfUnpaid: true, // never cancel an order whose payment was just verified
    })
    if (done) released += 1
  }
  return released
}
