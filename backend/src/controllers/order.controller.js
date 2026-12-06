import crypto from 'node:crypto'
import { matchedData } from 'express-validator'
import { Order } from '../models/Order.js'
import { ApiError } from '../utils/ApiError.js'
import { sendSuccess } from '../utils/helpers.js'
import { priceCart } from '../utils/pricing.js'
import { config } from '../config/env.js'
import { evaluateCoupon, redeemCoupon, releaseCoupon } from '../services/coupon.service.js'
import {
  CUSTOMER_CANCELLABLE,
  STATUS_TRANSITIONS,
  cancelOrder as cancelOrderService,
  releaseStock,
  reserveStock,
} from '../services/order.service.js'
import { isRazorpayEnabled } from '../services/razorpay.service.js'
import { buildBuyNowCart, findStockIssues, loadCart, pricingLines } from './cart.controller.js'

/** e.g. AV-261128-7K3QF — date + 5 random characters (unambiguous alphabet). */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const generateOrderNumber = () => {
  const d = new Date()
  const date = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`
  const rand = Array.from(crypto.randomBytes(5), (b) => ALPHABET[b % ALPHABET.length]).join('')
  return `AV-${date}-${rand}`
}

/** Finds an order the current user may see (owners and admins). Others get 404. */
const findOwnOrder = async (req) => {
  const order = await Order.findById(req.params.id)
  if (!order || (req.user.role !== 'admin' && String(order.user) !== String(req.user._id))) {
    throw ApiError.notFound('Order not found')
  }
  return order
}

/**
 * POST /api/orders — places an order from the signed-in user's cart, or — with
 * `buyNow` — for that single item only (the cart is left untouched).
 *
 * Body: { shippingAddress, email?, shippingMethod?, paymentMethod?, notes?, saveAddress?,
 *         buyNow?: { productId, size, color, quantity } }
 * Everything that affects money — prices, discounts, shipping, total — is
 * computed here from current product data. Totals sent by the client are ignored.
 *
 *  - Cash on delivery → status "confirmed", payment "unpaid" (collected on delivery)
 *  - Razorpay        → status "pending",   payment "unpaid" until the payment is
 *                      verified server-side (see payment.controller.js); stock is
 *                      held for PAYMENT_WINDOW_MINUTES and released if unpaid.
 */
export const createOrder = async (req, res) => {
  const { shippingAddress, shippingMethod = 'standard', paymentMethod = 'cod', notes = '', saveAddress = false, buyNow } = req.body

  if (paymentMethod === 'razorpay' && !isRazorpayEnabled()) {
    throw ApiError.badRequest('Online payment is not available right now — please choose cash on delivery')
  }

  const cart = buyNow ? await buildBuyNowCart(req.user._id, buyNow) : await loadCart(req.user._id)
  if (!cart.items.length) throw ApiError.badRequest('Your cart is empty')

  // 1. Stock check with a clear message before touching inventory
  const issues = findStockIssues(cart)
  if (issues.length) {
    throw new ApiError(409, issues[0].message, issues.map((i) => ({ field: `items.${i.itemId}`, message: i.message })))
  }

  // 2. Discount code (re-validated — it may have expired since it was applied)
  const lines = pricingLines(cart)
  const itemsPrice = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0)
  const coupon = cart.couponCode ? (await evaluateCoupon(cart.couponCode, { userId: req.user._id, itemsPrice })).coupon : null
  const totals = priceCart(lines, { coupon, shippingMethod })

  // 3. Reserve stock atomically; undo everything on any failure
  const reserved = []
  let couponRedeemed = false
  try {
    for (const line of cart.items) {
      const item = { product: line.product._id, size: line.size, quantity: line.quantity }
      if (!(await reserveStock(item))) {
        throw new ApiError(409, `${line.product.name} in size ${line.size} has just sold out — ${buyNow ? 'please choose another size' : 'please update your bag'}`)
      }
      reserved.push(item)
    }
    if (coupon) {
      couponRedeemed = await redeemCoupon(coupon)
      if (!couponRedeemed) throw ApiError.conflict(`${coupon.code} has just reached its usage limit — please remove it and try again`)
    }

    const isCod = paymentMethod === 'cod'
    const order = new Order({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      email: req.body.email || req.user.email,
      items: cart.items.map((l) => ({
        product: l.product._id,
        name: l.product.name,
        slug: l.product.slug,
        image: l.product.images[0]?.url ?? '',
        size: l.size,
        color: l.color,
        listPrice: l.product.price,
        price: l.product.finalPrice,
        quantity: l.quantity,
      })),
      shippingAddress,
      notes,
      subtotal: totals.subtotal,
      saleDiscount: totals.saleDiscount,
      couponCode: coupon?.code ?? '',
      couponDiscount: totals.couponDiscount,
      itemsPrice: totals.itemsPrice,
      shippingMethod: totals.shippingMethod,
      shippingPrice: totals.shippingPrice,
      totalPrice: totals.totalPrice,
      currency: config.currency,
      paymentMethod,
      paymentStatus: 'unpaid',
      expiresAt: isCod ? undefined : new Date(Date.now() + config.paymentWindowMinutes * 60 * 1000),
    })
    order.setStatus('pending', isCod ? 'Order placed — pay on delivery' : 'Order placed — awaiting payment')
    if (isCod) order.setStatus('confirmed', 'Order confirmed')

    // Retry on the (very unlikely) order-number collision
    for (let attempt = 0; ; attempt++) {
      try {
        await order.save()
        break
      } catch (err) {
        if (err.code === 11000 && err.keyPattern?.orderNumber && attempt < 3) order.orderNumber = generateOrderNumber()
        else throw err
      }
    }

    if (!buyNow) {
      cart.items = []
      cart.couponCode = ''
      await cart.save()
    }

    if (saveAddress) {
      req.user.address = shippingAddress
      if (!req.user.phone) req.user.phone = shippingAddress.phone
      await req.user.save()
    }

    sendSuccess(res, order, { status: 201 })
  } catch (err) {
    await Promise.all(reserved.map(releaseStock))
    if (couponRedeemed) await releaseCoupon(coupon.code)
    throw err
  }
}

/** GET /api/orders — the user's orders (?status= filter; admins may pass ?all=true). */
export const listOrders = async (req, res) => {
  const q = matchedData(req, { locations: ['query'] })
  const page = q.page ?? 1
  const limit = q.limit ?? 20
  const filter = q.all && req.user.role === 'admin' ? {} : { user: req.user._id }
  if (q.status) filter.status = q.status

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Order.countDocuments(filter),
  ])
  sendSuccess(res, orders, { meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } })
}

/** GET /api/orders/:id — owners and admins only (others get 404, not 403, to avoid leaking ids). */
export const getOrder = async (req, res) => {
  sendSuccess(res, await findOwnOrder(req))
}

/** POST /api/orders/:id/cancel — customers can cancel before the order is processed. */
export const cancelOrder = async (req, res) => {
  const order = await findOwnOrder(req)
  const allowedFrom = req.user.role === 'admin' ? ['pending', 'confirmed', 'processing'] : CUSTOMER_CANCELLABLE
  if (!allowedFrom.includes(order.status)) {
    throw ApiError.conflict(
      order.status === 'cancelled'
        ? 'This order has already been cancelled'
        : `This order is already ${order.status} and can no longer be cancelled`,
    )
  }
  const updated = await cancelOrderService(order, {
    reason: req.body.reason ?? '',
    note: req.user.role === 'admin' ? 'Cancelled by VOGUE' : 'Cancelled by customer',
    allowedFrom,
  })
  if (!updated) throw ApiError.conflict('This order can no longer be cancelled')
  sendSuccess(res, updated)
}

/**
 * PATCH /api/orders/:id/status (admin) — { status, note? }
 * Follows the status workflow. Online-payment orders can't progress until paid.
 * Delivering a cash-on-delivery order records the cash as collected.
 */
export const updateOrderStatus = async (req, res) => {
  const order = await Order.findById(req.params.id)
  if (!order) throw ApiError.notFound('Order not found')
  const { status, note = '' } = req.body

  if (!STATUS_TRANSITIONS[order.status].includes(status)) {
    throw ApiError.conflict(`Cannot change an order from "${order.status}" to "${status}"`)
  }
  if (status === 'cancelled') {
    const updated = await cancelOrderService(order, { reason: note || 'admin', note: note || 'Cancelled by VOGUE' })
    if (!updated) throw ApiError.conflict('This order can no longer be cancelled')
    return sendSuccess(res, updated)
  }
  if (order.paymentMethod === 'razorpay' && order.paymentStatus !== 'paid') {
    throw ApiError.conflict('This order is awaiting online payment and cannot be progressed yet')
  }

  order.setStatus(status, note)
  if (status === 'delivered' && order.paymentMethod === 'cod' && order.paymentStatus !== 'paid') {
    order.paymentStatus = 'paid'
    order.payment.paidAt = new Date()
    order.statusHistory.at(-1).note = note || 'Delivered — cash collected'
  }
  await order.save()
  sendSuccess(res, order)
}
