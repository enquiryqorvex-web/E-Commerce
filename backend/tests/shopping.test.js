/**
 * Phase 4 tests — profile & password, discounts, delivery options, stock
 * validation, wishlist → cart, checkout, order lifecycle and payment verification.
 *
 * Razorpay runs with dummy test credentials: no request ever reaches Razorpay —
 * provider order ids are set directly and signatures are computed locally,
 * exactly as Razorpay would sign them.
 */
process.env.NODE_ENV = 'test'
process.env.STORE_CURRENCY = 'USD' // amounts below are in dollars
process.env.RAZORPAY_KEY_ID = 'rzp_test_dummykey'
process.env.RAZORPAY_KEY_SECRET = 'test_key_secret_for_hmac'
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret'

import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import request from 'supertest'
import mongoose from 'mongoose'

const { config } = await import('../src/config/env.js')
const { connectDB, disconnectDB } = await import('../src/config/db.js')
const { createApp } = await import('../src/app.js')
const { User } = await import('../src/models/User.js')
const { Category } = await import('../src/models/Category.js')
const { Product } = await import('../src/models/Product.js')
const { Coupon } = await import('../src/models/Coupon.js')
const { Order } = await import('../src/models/Order.js')
const { releaseExpiredOrders } = await import('../src/services/order.service.js')

const app = createApp()
const api = () => request(app)
const auth = (token) => ({ Authorization: `Bearer ${token}` })
const s = {}

const ADDRESS = {
  fullName: 'Grace Hopper',
  line1: '1 Navy Yard Way',
  city: 'Arlington',
  state: 'VA',
  postalCode: '22202',
  country: 'United States',
  phone: '+1 703 555 0100',
}

const stockOf = async (id, size) => (await Product.findById(id)).stockFor(size)
const sign = (payload, secret) => crypto.createHmac('sha256', secret).update(payload).digest('hex')

const register = async (name, email) =>
  (await api().post('/api/auth/register').send({ name, email, username: email.split('@')[0], password: 'Secret123' }).expect(201)).body.data.token

const addToCart = (token, product, size = 'M', quantity = 1, color = 'Black') =>
  api().post('/api/cart').set(auth(token)).send({ productId: String(product._id), size, color, quantity })

before(async () => {
  assert.match(config.mongoUri, /test/i)
  await connectDB()
  await mongoose.connection.dropDatabase()
  await Promise.all([User.init(), Product.init(), Category.init(), Coupon.init(), Order.init()])

  const cat = await Category.create({ name: 'Women', slug: 'women' })
  const base = {
    category: cat._id,
    description: 'A test product used by the shopping test-suite.',
    images: [{ url: 'https://images.unsplash.com/photo-1', alt: 'x' }],
    colors: [{ name: 'Black', hex: '#111111' }, { name: 'Ivory', hex: '#f3eee4' }],
    sizes: ['S', 'M'],
  }
  const [coat, dress, scarf] = await Product.create([
    { ...base, name: 'Sale Coat', price: 200, discountPrice: 150, stock: [{ size: 'S', quantity: 5 }, { size: 'M', quantity: 5 }] },
    { ...base, name: 'Silk Dress', price: 80, stock: [{ size: 'S', quantity: 3 }, { size: 'M', quantity: 10 }] },
    { ...base, name: 'Wool Scarf', price: 40, stock: [{ size: 'S', quantity: 50 }, { size: 'M', quantity: 50 }] },
  ])
  Object.assign(s, { coat, dress, scarf })

  await Coupon.create([
    { code: 'WELCOME10', type: 'percent', value: 10, firstOrderOnly: true, perUserLimit: 1, description: '10% off your first order' },
    { code: 'BIG50', type: 'fixed', value: 50, minSubtotal: 300, perUserLimit: 0 },
    { code: 'EXPIRED5', type: 'percent', value: 5, expiresAt: new Date(Date.now() - 1000) },
    { code: 'ONCEONLY', type: 'fixed', value: 5, usageLimit: 1, perUserLimit: 0 },
  ])

  await User.create({ name: 'Admin', email: 'admin@test.local', password: 'Admin12345', role: 'admin' })
  s.admin = (await api().post('/api/auth/admin/login').send({ identifier: 'admin@test.local', password: 'Admin12345' })).body.data.token
  s.grace = await register('Grace Hopper', 'grace@example.com')
  s.alan = await register('Alan Turing', 'alan@example.com')
})

after(async () => {
  await mongoose.connection.dropDatabase()
  await disconnectDB()
})

/* ═══════════════ Profile & password ═══════════════ */

describe('Profile', () => {
  it('GET /api/auth/profile returns the signed-in user without secrets', async () => {
    const res = await api().get('/api/auth/profile').set(auth(s.grace)).expect(200)
    assert.equal(res.body.data.user.email, 'grace@example.com')
    assert.ok(!JSON.stringify(res.body).includes('password'))
  })

  it('updates name, phone and default address', async () => {
    const res = await api()
      .put('/api/auth/profile')
      .set(auth(s.grace))
      .send({ name: 'Grace B. Hopper', phone: '+1 703 555 0100', address: ADDRESS })
      .expect(200)
    assert.equal(res.body.data.user.name, 'Grace B. Hopper')
    assert.equal(res.body.data.user.address.city, 'Arlington')
  })

  it('validates profile fields (400)', async () => {
    const res = await api().put('/api/auth/profile').set(auth(s.grace)).send({ phone: 'call me', address: { ...ADDRESS, postalCode: '!' } }).expect(400)
    const fields = res.body.errors.map((e) => e.field)
    assert.ok(fields.includes('phone') && fields.includes('address.postalCode'))
  })

  it('cannot take another account’s email (409) or change role/password here (400)', async () => {
    await api().put('/api/auth/profile').set(auth(s.grace)).send({ email: 'alan@example.com' }).expect(409)
    await api().put('/api/auth/profile').set(auth(s.grace)).send({ role: 'admin' }).expect(400)
    await api().put('/api/auth/profile').set(auth(s.grace)).send({ password: 'Hacked123' }).expect(400)
  })

  it('requires authentication (401)', async () => {
    await api().put('/api/auth/profile').send({ name: 'X Y' }).expect(401)
  })
})

describe('Change password', () => {
  it('rejects a wrong current password and weak new passwords (400)', async () => {
    const wrong = await api().put('/api/auth/change-password').set(auth(s.alan)).send({ currentPassword: 'Nope1234', newPassword: 'NewSecret456' }).expect(400)
    assert.equal(wrong.body.errors[0].field, 'currentPassword')
    await api().put('/api/auth/change-password').set(auth(s.alan)).send({ currentPassword: 'Secret123', newPassword: 'short' }).expect(400)
    await api().put('/api/auth/change-password').set(auth(s.alan)).send({ currentPassword: 'Secret123', newPassword: 'Secret123' }).expect(400)
  })

  it('changes the password, returns a fresh token and revokes old tokens', async () => {
    const oldToken = s.alan
    // JWT "iat" has 1-second resolution — make sure the change happens after the old token's second
    await new Promise((r) => setTimeout(r, 1100))
    const res = await api().put('/api/auth/change-password').set(auth(oldToken)).send({ currentPassword: 'Secret123', newPassword: 'NewSecret456' }).expect(200)
    s.alan = res.body.data.token
    assert.ok(s.alan && s.alan !== oldToken)

    const revoked = await api().get('/api/auth/me').set(auth(oldToken)).expect(401)
    assert.match(revoked.body.message, /password was changed/i)
    await api().get('/api/auth/me').set(auth(s.alan)).expect(200)
  })

  it('only the new password works for sign-in', async () => {
    await api().post('/api/auth/login').send({ email: 'alan@example.com', password: 'Secret123' }).expect(401)
    await api().post('/api/auth/login').send({ email: 'alan@example.com', password: 'NewSecret456' }).expect(200)
  })
})

/* ═══════════════ Cart: discounts, delivery, stock ═══════════════ */

describe('Cart pricing', () => {
  it('reports regular subtotal, sale savings and delivery options', async () => {
    await addToCart(s.grace, s.coat, 'M', 1).expect(201) // $200 → $150
    const res = await api().get('/api/cart').set(auth(s.grace)).expect(200)
    const c = res.body.data
    assert.equal(c.subtotal, 200)
    assert.equal(c.saleDiscount, 50)
    assert.equal(c.itemsPrice, 150)
    assert.equal(c.shippingPrice, 0, 'free standard shipping at $150')
    assert.deepEqual(c.shippingOptions.map((o) => [o.id, o.price]), [['standard', 0], ['express', 18]])
    assert.equal(c.totalPrice, 150)
    assert.equal(c.canCheckout, true)
    assert.equal(c.items[0].lineSavings, 50)
  })

  it('prices express delivery when requested', async () => {
    const res = await api().get('/api/cart?shippingMethod=express').set(auth(s.grace)).expect(200)
    assert.equal(res.body.data.shippingPrice, 18)
    assert.equal(res.body.data.totalPrice, 168)
    await api().get('/api/cart?shippingMethod=drone').set(auth(s.grace)).expect(400)
  })
})

describe('Discount codes', () => {
  it('rejects unknown, expired and below-minimum codes with clear messages', async () => {
    const unknown = await api().post('/api/cart/coupon').set(auth(s.grace)).send({ code: 'NOPE99' }).expect(400)
    assert.match(unknown.body.message, /not valid/i)
    const expired = await api().post('/api/cart/coupon').set(auth(s.grace)).send({ code: 'EXPIRED5' }).expect(400)
    assert.match(expired.body.message, /expired/i)
    const min = await api().post('/api/cart/coupon').set(auth(s.grace)).send({ code: 'BIG50' }).expect(400)
    assert.match(min.body.message, /\$300/)
    await api().post('/api/cart/coupon').set(auth(s.grace)).send({ code: '<script>' }).expect(400)
  })

  it('applies a valid code (case-insensitive) and recalculates totals', async () => {
    const res = await api().post('/api/cart/coupon').set(auth(s.grace)).send({ code: 'welcome10' }).expect(200)
    const c = res.body.data
    assert.equal(c.coupon.code, 'WELCOME10')
    assert.equal(c.coupon.valid, true)
    assert.equal(c.couponDiscount, 15) // 10% of $150
    assert.equal(c.discountTotal, 65) // 50 sale + 15 code
    // $135 after the code is below the free-shipping threshold → $8 standard shipping
    assert.equal(c.shippingPrice, 8)
    assert.equal(c.totalPrice, 143)
  })

  it('removes a code', async () => {
    const res = await api().delete('/api/cart/coupon').set(auth(s.grace)).expect(200)
    assert.equal(res.body.data.coupon, null)
    assert.equal(res.body.data.totalPrice, 150)
    await api().post('/api/cart/coupon').set(auth(s.grace)).send({ code: 'WELCOME10' }).expect(200)
  })

  it('needs a non-empty cart', async () => {
    await api().post('/api/cart/coupon').set(auth(s.alan)).send({ code: 'WELCOME10' }).expect(400)
  })
})

describe('Stock validation before checkout', () => {
  it('flags lines that exceed current stock and blocks checkout', async () => {
    await addToCart(s.alan, s.dress, 'S', 3).expect(201)
    await Product.updateOne({ _id: s.dress._id, 'stock.size': 'S' }, { $set: { 'stock.$.quantity': 1 } })
    const res = await api().get('/api/cart').set(auth(s.alan)).expect(200)
    assert.equal(res.body.data.canCheckout, false)
    assert.equal(res.body.data.issues[0].type, 'insufficient')
    assert.equal(res.body.data.issues[0].available, 1)

    const order = await api().post('/api/orders').set(auth(s.alan)).send({ shippingAddress: ADDRESS }).expect(409)
    assert.match(order.body.message, /Only 1/)
    assert.equal(await stockOf(s.dress._id, 'S'), 1, 'stock untouched by a rejected order')
  })

  it('flags sold-out lines', async () => {
    await Product.updateOne({ _id: s.dress._id, 'stock.size': 'S' }, { $set: { 'stock.$.quantity': 0 } })
    const res = await api().get('/api/cart').set(auth(s.alan)).expect(200)
    assert.equal(res.body.data.issues[0].type, 'sold_out')
    await api().delete('/api/cart').set(auth(s.alan)).expect(200)
    await Product.updateOne({ _id: s.dress._id, 'stock.size': 'S' }, { $set: { 'stock.$.quantity': 3 } })
  })
})

/* ═══════════════ Wishlist → cart ═══════════════ */

describe('Move wishlist item to cart', () => {
  it('requires a size and colour, and keeps the item if it fails', async () => {
    await api().post('/api/wishlist').set(auth(s.alan)).send({ productId: String(s.scarf._id) }).expect(201)
    await api().post(`/api/wishlist/${s.scarf._id}/move-to-cart`).set(auth(s.alan)).send({}).expect(400)
    await api().post(`/api/wishlist/${s.scarf._id}/move-to-cart`).set(auth(s.alan)).send({ size: 'XXL', color: 'Black' }).expect(400)
    const wl = await api().get('/api/wishlist').set(auth(s.alan)).expect(200)
    assert.equal(wl.body.data.products.length, 1)
  })

  it('moves the chosen variant into the cart and out of the wishlist', async () => {
    const res = await api().post(`/api/wishlist/${s.scarf._id}/move-to-cart`).set(auth(s.alan)).send({ size: 'M', color: 'Ivory', quantity: 2 }).expect(200)
    assert.equal(res.body.data.wishlist.products.length, 0)
    const line = res.body.data.cart.items.find((i) => i.product.name === 'Wool Scarf')
    assert.equal(line.quantity, 2)
    assert.equal(line.color, 'Ivory')
  })

  it('404s when the product is not in the wishlist', async () => {
    await api().post(`/api/wishlist/${s.scarf._id}/move-to-cart`).set(auth(s.alan)).send({ size: 'M', color: 'Ivory' }).expect(404)
  })
})

/* ═══════════════ Checkout & orders ═══════════════ */

describe('Checkout', () => {
  it('rejects client-supplied totals', async () => {
    const res = await api().post('/api/orders').set(auth(s.grace)).send({ shippingAddress: ADDRESS, totalPrice: 1 }).expect(400)
    assert.match(res.body.errors[0].message, /calculated by the server/)
  })

  it('places a cash-on-delivery order with a code and express delivery — server-priced', async () => {
    const before = await stockOf(s.coat._id, 'M')
    const res = await api()
      .post('/api/orders')
      .set(auth(s.grace))
      .send({ shippingAddress: ADDRESS, shippingMethod: 'express', paymentMethod: 'cod', saveAddress: true })
      .expect(201)
    const o = res.body.data
    s.graceOrder = o.id
    assert.match(o.orderNumber, /^AV-\d{6}-[A-Z2-9]{5}$/)
    assert.equal(o.subtotal, 200)
    assert.equal(o.saleDiscount, 50)
    assert.equal(o.couponCode, 'WELCOME10')
    assert.equal(o.couponDiscount, 15)
    assert.equal(o.shippingPrice, 18)
    assert.equal(o.totalPrice, 153) // 150 − 15 + 18
    assert.equal(o.status, 'confirmed')
    assert.equal(o.paymentStatus, 'unpaid')
    assert.equal(o.email, 'grace@example.com')
    assert.equal(o.items[0].listPrice, 200)
    assert.equal(await stockOf(s.coat._id, 'M'), before - 1)
    assert.equal((await Coupon.findOne({ code: 'WELCOME10' })).usedCount, 1)

    const cart = await api().get('/api/cart').set(auth(s.grace)).expect(200)
    assert.equal(cart.body.data.items.length, 0)
    assert.equal(cart.body.data.coupon, null)
  })

  it('order numbers are unique', async () => {
    const { generateOrderNumber } = await import('../src/controllers/order.controller.js')
    const many = new Set(Array.from({ length: 2000 }, generateOrderNumber))
    assert.equal(many.size, 2000)
  })

  it('first-order codes cannot be reused', async () => {
    await addToCart(s.grace, s.scarf, 'M', 1).expect(201)
    const res = await api().post('/api/cart/coupon').set(auth(s.grace)).send({ code: 'WELCOME10' }).expect(400)
    assert.match(res.body.message, /first order/)
  })

  it('usage-limited codes stop after the limit', async () => {
    await api().post('/api/cart/coupon').set(auth(s.grace)).send({ code: 'ONCEONLY' }).expect(200)
    await api().post('/api/orders').set(auth(s.grace)).send({ shippingAddress: ADDRESS }).expect(201)
    await addToCart(s.alan, s.dress, 'M', 1).expect(201)
    const res = await api().post('/api/cart/coupon').set(auth(s.alan)).send({ code: 'ONCEONLY' }).expect(400)
    assert.match(res.body.message, /usage limit/)
  })

  it('saved the address to the profile when asked', async () => {
    const me = await api().get('/api/auth/me').set(auth(s.grace)).expect(200)
    assert.equal(me.body.data.user.address.line1, ADDRESS.line1)
  })
})

describe('Orders', () => {
  it('My Orders can filter by status', async () => {
    const all = await api().get('/api/orders').set(auth(s.grace)).expect(200)
    assert.equal(all.body.data.length, 2)
    const confirmed = await api().get('/api/orders?status=confirmed').set(auth(s.grace)).expect(200)
    assert.equal(confirmed.body.data.length, 2)
    await api().get('/api/orders?status=lost').set(auth(s.grace)).expect(400)
  })

  it('customers cannot see or cancel other people’s orders (404)', async () => {
    await api().get(`/api/orders/${s.graceOrder}`).set(auth(s.alan)).expect(404)
    await api().post(`/api/orders/${s.graceOrder}/cancel`).set(auth(s.alan)).expect(404)
  })

  it('customer cancels a confirmed order → stock and code are released', async () => {
    const before = await stockOf(s.coat._id, 'M')
    const res = await api().post(`/api/orders/${s.graceOrder}/cancel`).set(auth(s.grace)).send({ reason: 'Changed my mind' }).expect(200)
    assert.equal(res.body.data.status, 'cancelled')
    assert.equal(res.body.data.statusHistory.at(-1).status, 'cancelled')
    assert.equal(await stockOf(s.coat._id, 'M'), before + 1)
    assert.equal((await Coupon.findOne({ code: 'WELCOME10' })).usedCount, 0)
    await api().post(`/api/orders/${s.graceOrder}/cancel`).set(auth(s.grace)).expect(409)
  })

  it('admin moves an order through the workflow; COD becomes paid on delivery', async () => {
    const [order] = (await api().get('/api/orders?status=confirmed').set(auth(s.grace))).body.data
    const step = (status) => api().patch(`/api/orders/${order.id}/status`).set(auth(s.admin)).send({ status })

    await api().patch(`/api/orders/${order.id}/status`).set(auth(s.grace)).send({ status: 'shipped' }).expect(403)
    await step('shipped').expect(409) // can't skip processing
    await step('processing').expect(200)
    await step('shipped').expect(200)
    await api().post(`/api/orders/${order.id}/cancel`).set(auth(s.grace)).expect(409) // too late to cancel
    const delivered = await step('delivered').expect(200)
    assert.equal(delivered.body.data.paymentStatus, 'paid')
    assert.deepEqual(delivered.body.data.statusHistory.map((h) => h.status), ['pending', 'confirmed', 'processing', 'shipped', 'delivered'])
    await step('processing').expect(409)
  })
})

/* ═══════════════ Payments (Razorpay) ═══════════════ */

describe('Payments', () => {
  it('exposes only the public key id', async () => {
    const res = await api().get('/api/payments/config').expect(200)
    assert.equal(res.body.data.methods.razorpay.enabled, true)
    assert.equal(res.body.data.methods.razorpay.keyId, 'rzp_test_dummykey')
    assert.ok(!JSON.stringify(res.body).includes(process.env.RAZORPAY_KEY_SECRET))
  })

  it('an online-payment order waits for payment and holds stock', async () => {
    await addToCart(s.alan, s.scarf, 'S', 2).expect(201)
    const res = await api().post('/api/orders').set(auth(s.alan)).send({ shippingAddress: ADDRESS, paymentMethod: 'razorpay' }).expect(201)
    s.rzpOrder = res.body.data
    assert.equal(s.rzpOrder.status, 'pending')
    assert.equal(s.rzpOrder.paymentStatus, 'unpaid')
    assert.ok(new Date(s.rzpOrder.expiresAt) > new Date())
  })

  it('admins cannot progress an unpaid online order', async () => {
    await api().patch(`/api/orders/${s.rzpOrder.id}/status`).set(auth(s.admin)).send({ status: 'confirmed' }).expect(409)
  })

  it('verification fails without a matching provider order', async () => {
    await api()
      .post('/api/payments/razorpay/verify')
      .set(auth(s.alan))
      .send({ orderId: s.rzpOrder.id, razorpay_order_id: 'order_NOTOURS1', razorpay_payment_id: 'pay_TEST0001', razorpay_signature: 'a'.repeat(64) })
      .expect(400)
  })

  it('a forged signature never marks the order paid', async () => {
    await Order.updateOne({ _id: s.rzpOrder.id }, { $set: { 'payment.provider': 'razorpay', 'payment.providerOrderId': 'order_TEST1234' } })
    await api()
      .post('/api/payments/razorpay/verify')
      .set(auth(s.alan))
      .send({ orderId: s.rzpOrder.id, razorpay_order_id: 'order_TEST1234', razorpay_payment_id: 'pay_TEST0001', razorpay_signature: sign('order_TEST1234|pay_TEST0001', 'wrong-secret') })
      .expect(400)
    const order = await Order.findById(s.rzpOrder.id)
    assert.equal(order.paymentStatus, 'unpaid')
    assert.equal(order.status, 'pending')
  })

  it('other customers cannot verify payments for my order (404)', async () => {
    await api()
      .post('/api/payments/razorpay/verify')
      .set(auth(s.grace))
      .send({ orderId: s.rzpOrder.id, razorpay_order_id: 'order_TEST1234', razorpay_payment_id: 'pay_TEST0001', razorpay_signature: sign('order_TEST1234|pay_TEST0001', process.env.RAZORPAY_KEY_SECRET) })
      .expect(404)
  })

  it('a valid signature marks the order paid and confirmed (idempotent)', async () => {
    const body = {
      orderId: s.rzpOrder.id,
      razorpay_order_id: 'order_TEST1234',
      razorpay_payment_id: 'pay_TEST0001',
      razorpay_signature: sign('order_TEST1234|pay_TEST0001', process.env.RAZORPAY_KEY_SECRET),
    }
    const res = await api().post('/api/payments/razorpay/verify').set(auth(s.alan)).send(body).expect(200)
    assert.equal(res.body.data.paymentStatus, 'paid')
    assert.equal(res.body.data.status, 'confirmed')
    assert.equal(res.body.data.payment.providerPaymentId, 'pay_TEST0001')
    assert.equal(res.body.data.expiresAt, undefined)

    const again = await api().post('/api/payments/razorpay/verify').set(auth(s.alan)).send(body).expect(200)
    assert.equal(again.body.data.statusHistory.filter((h) => h.status === 'confirmed').length, 1)
  })

  it('webhooks require a valid signature', async () => {
    const payload = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_X', order_id: 'order_X' } } } })
    await api().post('/api/payments/razorpay/webhook').set('Content-Type', 'application/json').set('X-Razorpay-Signature', 'bad').send(payload).expect(400)
  })

  it('a signed payment.captured webhook confirms payment (closed-tab case)', async () => {
    await addToCart(s.alan, s.scarf, 'S', 1).expect(201)
    const order = (await api().post('/api/orders').set(auth(s.alan)).send({ shippingAddress: ADDRESS, paymentMethod: 'razorpay' }).expect(201)).body.data
    await Order.updateOne({ _id: order.id }, { $set: { 'payment.providerOrderId': 'order_HOOK5678' } })

    const payload = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_HOOK0001', order_id: 'order_HOOK5678' } } } })
    await api()
      .post('/api/payments/razorpay/webhook')
      .set('Content-Type', 'application/json')
      .set('X-Razorpay-Signature', sign(payload, process.env.RAZORPAY_WEBHOOK_SECRET))
      .send(payload)
      .expect(200)
    const updated = await Order.findById(order.id)
    assert.equal(updated.paymentStatus, 'paid')
    assert.equal(updated.status, 'confirmed')
  })

  it('unpaid online orders release stock after the payment window; paid ones are kept', async () => {
    await addToCart(s.alan, s.scarf, 'S', 4).expect(201)
    const unpaid = (await api().post('/api/orders').set(auth(s.alan)).send({ shippingAddress: ADDRESS, paymentMethod: 'razorpay' }).expect(201)).body.data
    const held = await stockOf(s.scarf._id, 'S')

    await Order.updateMany({ paymentMethod: 'razorpay' }, { $set: { expiresAt: new Date(Date.now() - 1000) } })
    const released = await releaseExpiredOrders()
    assert.equal(released, 1, 'only the unpaid order is released')

    const order = await Order.findById(unpaid.id)
    assert.equal(order.status, 'cancelled')
    assert.equal(await stockOf(s.scarf._id, 'S'), held + 4)
    assert.equal((await Order.findById(s.rzpOrder.id)).status, 'confirmed')
  })
})
