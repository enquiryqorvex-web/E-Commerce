import crypto from 'node:crypto'
import { config } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

/**
 * Razorpay integration (server side). Uses the REST API directly — no SDK.
 * Docs: https://razorpay.com/docs/payments/server-integration/
 *
 * Flow:
 *   1. Our order is created (status "pending", payment "unpaid", stock reserved).
 *   2. createRazorpayOrder() registers the amount with Razorpay.
 *   3. The browser opens Razorpay Checkout and receives
 *      { razorpay_order_id, razorpay_payment_id, razorpay_signature }.
 *   4. verifyPaymentSignature() checks the HMAC on the server before the
 *      order is marked paid. The webhook (payment.captured) is a second,
 *      independent confirmation and also covers closed browser tabs.
 */

const API_BASE = 'https://api.razorpay.com/v1'

export const isRazorpayEnabled = () => config.razorpay.enabled

const assertEnabled = () => {
  if (!isRazorpayEnabled()) throw new ApiError(503, 'Online payment is not available right now')
}

/** Amount in the smallest currency unit (e.g. cents / paise). */
export const toMinorUnits = (amount) => Math.round(amount * 100)

/** Constant-time comparison of two hex signatures. */
const safeEqual = (a, b) => {
  const left = Buffer.from(String(a), 'utf8')
  const right = Buffer.from(String(b), 'utf8')
  return left.length === right.length && crypto.timingSafeEqual(left, right)
}

const hmac = (payload, secret) => crypto.createHmac('sha256', secret).update(payload).digest('hex')

/** Checkout callback: signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export const verifyPaymentSignature = ({ razorpayOrderId, razorpayPaymentId, signature }) => {
  assertEnabled()
  if (!razorpayOrderId || !razorpayPaymentId || !signature) return false
  return safeEqual(hmac(`${razorpayOrderId}|${razorpayPaymentId}`, config.razorpay.keySecret), signature)
}

/** Webhooks: signature = HMAC_SHA256(raw request body, webhook_secret). */
export const verifyWebhookSignature = (rawBody, signature) => {
  if (!config.razorpay.webhookSecret || !signature) return false
  return safeEqual(hmac(rawBody, config.razorpay.webhookSecret), signature)
}

/** Creates a Razorpay order for one of our orders. */
export const createRazorpayOrder = async (order) => {
  assertEnabled()
  const auth = Buffer.from(`${config.razorpay.keyId}:${config.razorpay.keySecret}`).toString('base64')

  let response
  try {
    response = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: toMinorUnits(order.totalPrice),
        currency: order.currency || config.currency,
        receipt: order.orderNumber,
        notes: { orderId: String(order._id), orderNumber: order.orderNumber },
      }),
      signal: AbortSignal.timeout(10000),
    })
  } catch {
    throw new ApiError(502, 'Could not reach the payment provider — please try again')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    // Log provider detail server-side only
    console.error('Razorpay order creation failed:', response.status, data?.error?.description)
    throw new ApiError(502, 'The payment provider rejected the request — please try again')
  }
  return data // { id, amount, currency, status, … }
}
