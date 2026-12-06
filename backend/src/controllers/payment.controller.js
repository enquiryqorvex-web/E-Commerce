import { Order } from '../models/Order.js'
import { ApiError } from '../utils/ApiError.js'
import { sendSuccess } from '../utils/helpers.js'
import { config } from '../config/env.js'
import {
  createRazorpayOrder,
  isRazorpayEnabled,
  toMinorUnits,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../services/razorpay.service.js'

/**
 * Marks an order paid — called ONLY after a verified signature (checkout callback
 * or webhook). Atomic and idempotent: an already-paid order is left untouched.
 */
const markPaid = async ({ providerOrderId, providerPaymentId, source }) => {
  const now = new Date()
  const order = await Order.findOneAndUpdate(
    { 'payment.providerOrderId': providerOrderId, paymentStatus: { $ne: 'paid' } },
    { $set: { paymentStatus: 'paid', 'payment.providerPaymentId': providerPaymentId, 'payment.paidAt': now, 'payment.failureReason': '' }, $unset: { expiresAt: 1 } },
    { returnDocument: 'after' },
  )
  if (!order) return Order.findOne({ 'payment.providerOrderId': providerOrderId })

  if (order.status === 'pending') {
    order.setStatus('confirmed', `Payment received (${source})`)
  } else if (order.status === 'cancelled') {
    // Paid after the payment window closed — money must go back
    order.statusHistory.push({ status: 'cancelled', note: 'Payment received after cancellation — refund required', at: now })
  }
  await order.save()
  return order
}

/** GET /api/payments/config — what the storefront may offer (public key only). */
export const getPaymentConfig = (_req, res) => {
  sendSuccess(res, {
    currency: config.currency,
    methods: {
      cod: { enabled: true },
      razorpay: { enabled: isRazorpayEnabled(), keyId: isRazorpayEnabled() ? config.razorpay.keyId : null },
    },
  })
}

/** POST /api/payments/razorpay/order — { orderId } → Razorpay order for Checkout. */
export const createPaymentOrder = async (req, res) => {
  if (!isRazorpayEnabled()) throw new ApiError(503, 'Online payment is not available right now')

  const order = await Order.findById(req.body.orderId)
  if (!order || String(order.user) !== String(req.user._id)) throw ApiError.notFound('Order not found')
  if (order.paymentMethod !== 'razorpay') throw ApiError.badRequest('This order is not set up for online payment')
  if (order.paymentStatus === 'paid') throw ApiError.conflict('This order has already been paid')
  if (order.status !== 'pending') throw ApiError.conflict('This order can no longer be paid')

  // Re-use the provider order if one already exists for the same amount (retries)
  if (!order.payment.providerOrderId || order.payment.amount !== toMinorUnits(order.totalPrice)) {
    const rzp = await createRazorpayOrder(order)
    order.payment.provider = 'razorpay'
    order.payment.providerOrderId = rzp.id
    order.payment.amount = rzp.amount
    order.payment.currency = rzp.currency
    await order.save()
  }

  sendSuccess(res, {
    keyId: config.razorpay.keyId,
    razorpayOrderId: order.payment.providerOrderId,
    amount: order.payment.amount,
    currency: order.payment.currency,
    orderNumber: order.orderNumber,
    prefill: { name: order.shippingAddress.fullName, email: order.email, contact: order.shippingAddress.phone },
  })
}

/**
 * POST /api/payments/razorpay/verify
 * { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature }
 * The ONLY client-facing way an order becomes "paid": the HMAC signature must match.
 */
export const verifyPayment = async (req, res) => {
  const { orderId, razorpay_order_id: rzpOrderId, razorpay_payment_id: rzpPaymentId, razorpay_signature: signature } = req.body

  const order = await Order.findById(orderId)
  if (!order || String(order.user) !== String(req.user._id)) throw ApiError.notFound('Order not found')
  if (!order.payment.providerOrderId || order.payment.providerOrderId !== rzpOrderId) {
    throw ApiError.badRequest('Payment does not match this order')
  }

  if (!verifyPaymentSignature({ razorpayOrderId: rzpOrderId, razorpayPaymentId: rzpPaymentId, signature })) {
    await Order.updateOne(
      { _id: order._id, paymentStatus: { $ne: 'paid' } },
      { $set: { 'payment.failureReason': 'Signature verification failed' } },
    )
    throw ApiError.badRequest('Payment verification failed — you have not been charged twice. Please contact us if money left your account.')
  }

  const updated = await markPaid({ providerOrderId: rzpOrderId, providerPaymentId: rzpPaymentId, source: 'verified at checkout' })
  sendSuccess(res, updated)
}

/**
 * POST /api/payments/razorpay/webhook — raw body, signed with RAZORPAY_WEBHOOK_SECRET.
 * Confirms payments even if the customer closed the browser before verification.
 */
export const razorpayWebhook = async (req, res) => {
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : ''
  if (!verifyWebhookSignature(rawBody, req.get('x-razorpay-signature'))) {
    throw ApiError.badRequest('Invalid webhook signature')
  }

  let event
  try {
    event = JSON.parse(rawBody)
  } catch {
    throw ApiError.badRequest('Malformed webhook payload')
  }

  const payment = event?.payload?.payment?.entity
  if (payment?.order_id) {
    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      await markPaid({ providerOrderId: payment.order_id, providerPaymentId: payment.id, source: 'webhook' })
    } else if (event.event === 'payment.failed') {
      await Order.updateOne(
        { 'payment.providerOrderId': payment.order_id, paymentStatus: { $ne: 'paid' } },
        { $set: { paymentStatus: 'failed', 'payment.failureReason': payment.error_description ?? 'Payment failed' } },
      )
    }
  }
  // Always 200 for valid, signed events so Razorpay doesn't retry needlessly
  res.json({ received: true })
}
