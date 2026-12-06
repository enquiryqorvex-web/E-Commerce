/**
 * Phase 5 — admin dashboard API: access control, analytics, products,
 * uploads, inventory, categories, orders and customers. Real MongoDB (test DB).
 */
process.env.NODE_ENV = 'test'
process.env.STORE_CURRENCY = 'USD' // amounts below are in dollars

import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import request from 'supertest'
import mongoose from 'mongoose'

const { config } = await import('../src/config/env.js')
const { connectDB, disconnectDB } = await import('../src/config/db.js')
const { createApp } = await import('../src/app.js')
const { User } = await import('../src/models/User.js')
const { Category } = await import('../src/models/Category.js')
const { Product } = await import('../src/models/Product.js')
const { Order } = await import('../src/models/Order.js')
const { UPLOAD_ROOT } = await import('../src/middleware/upload.js')

const app = createApp()
const api = () => request(app)
const auth = (t) => ({ Authorization: `Bearer ${t}` })
const s = { uploaded: [] }

const ADDRESS = { fullName: 'Grace Hopper', line1: '1 Navy Yard Way', city: 'Arlington', postalCode: '22202', country: 'United States', phone: '+1 703 555 0100' }

// Smallest valid PNG (1×1)
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082', 'hex')

const ADMIN_GETS = ['/api/admin/stats', '/api/admin/products', '/api/admin/categories', '/api/admin/orders', '/api/admin/customers']

before(async () => {
  assert.match(config.mongoUri, /test/i)
  await connectDB()
  await mongoose.connection.dropDatabase()
  await Promise.all([User.init(), Product.init(), Category.init(), Order.init()])

  const [women, men] = await Category.create([
    { name: 'Women', slug: 'women', sortOrder: 1 },
    { name: 'Men', slug: 'men', sortOrder: 2 },
  ])
  Object.assign(s, { women, men })
  const base = { description: 'A product used by the admin test-suite.', images: [{ url: 'https://images.unsplash.com/photo-1' }], colors: [{ name: 'Black', hex: '#111111' }] }
  const [coat, tee] = await Product.create([
    { ...base, name: 'Wool Coat', category: women._id, price: 300, sizes: ['S', 'M'], stock: [{ size: 'S', quantity: 2 }, { size: 'M', quantity: 10 }] },
    { ...base, name: 'Cotton Tee', category: men._id, price: 30, sizes: ['M'], stock: [{ size: 'M', quantity: 0 }] },
  ])
  Object.assign(s, { coat, tee })

  await User.create({ name: 'Admin', email: 'admin@test.local', password: 'Admin12345', role: 'admin' })
  s.admin = (await api().post('/api/auth/admin/login').send({ identifier: 'admin@test.local', password: 'Admin12345' })).body.data.token
  const reg = await api().post('/api/auth/register').send({ name: 'Grace Hopper', email: 'grace@example.com', username: 'grace', password: 'Secret123' })
  s.customer = reg.body.data.token
  s.customerId = reg.body.data.user.id
  await api().put('/api/auth/profile').set(auth(s.customer)).send({ phone: '+1 703 555 0100', address: ADDRESS })
  await api().post('/api/auth/register').send({ name: 'Alan Turing', email: 'alan@example.com', username: 'alan', password: 'Secret123' })

  // Two orders for Grace (one later cancelled)
  await api().post('/api/cart').set(auth(s.customer)).send({ productId: String(coat._id), size: 'M', color: 'Black', quantity: 2 })
  s.order1 = (await api().post('/api/orders').set(auth(s.customer)).send({ shippingAddress: ADDRESS })).body.data
  await api().post('/api/cart').set(auth(s.customer)).send({ productId: String(coat._id), size: 'M', color: 'Black', quantity: 1 })
  s.order2 = (await api().post('/api/orders').set(auth(s.customer)).send({ shippingAddress: ADDRESS })).body.data
})

after(async () => {
  for (const url of s.uploaded) await fs.rm(path.join(UPLOAD_ROOT, new URL(url).pathname.replace('/uploads/', '')), { force: true })
  await mongoose.connection.dropDatabase()
  await disconnectDB()
})

/* ═══════════════ Access control ═══════════════ */

describe('Admin access control', () => {
  it('admin login returns the admin role', async () => {
    const res = await api().get('/api/auth/me').set(auth(s.admin)).expect(200)
    assert.equal(res.body.data.user.role, 'admin')
  })

  it('guests get 401 on every admin endpoint', async () => {
    for (const url of ADMIN_GETS) await api().get(url).expect(401)
    await api().post('/api/admin/uploads').expect(401)
    await api().patch(`/api/admin/products/${s.coat._id}/stock`).send({ stock: [] }).expect(401)
  })

  it('customers get 403 on every admin endpoint and admin-only mutations', async () => {
    for (const url of ADMIN_GETS) {
      const res = await api().get(url).set(auth(s.customer)).expect(403)
      assert.match(res.body.message, /admin/i)
    }
    await api().patch(`/api/admin/products/${s.coat._id}/stock`).set(auth(s.customer)).send({ stock: [{ size: 'S', quantity: 99 }] }).expect(403)
    await api().put(`/api/categories/${s.women._id}`).set(auth(s.customer)).send({ name: 'Hacked' }).expect(403)
    await api().delete(`/api/categories/${s.women._id}`).set(auth(s.customer)).expect(403)
    await api().delete(`/api/products/${s.coat._id}`).set(auth(s.customer)).expect(403)
    await api().patch(`/api/orders/${s.order1.id}/status`).set(auth(s.customer)).send({ status: 'processing' }).expect(403)
    assert.equal((await Product.findById(s.coat._id)).stockFor('S'), 2, 'nothing changed')
  })
})

/* ═══════════════ Dashboard ═══════════════ */

describe('Dashboard stats', () => {
  it('reports totals, statuses, low stock, recent orders and a full daily series', async () => {
    const res = await api().get('/api/admin/stats?days=30').set(auth(s.admin)).expect(200)
    const d = res.body.data
    assert.equal(d.totals.revenue, 900) // 2×300 + 1×300 (free shipping)
    assert.equal(d.totals.orders, 2)
    assert.equal(d.totals.products, 2)
    assert.equal(d.totals.customers, 2, 'admins are not counted as customers')
    assert.equal(d.totals.pendingOrders, 2)
    assert.equal(d.totals.lowStockProducts, 2) // coat S=2, tee M=0
    assert.equal(d.totals.outOfStockProducts, 1)
    assert.equal(d.totals.averageOrderValue, 450)
    assert.equal(d.salesSeries.length, 30)
    assert.equal(d.salesSeries.at(-1).revenue, 900)
    assert.equal(d.recentOrders[0].customer.name, 'Grace Hopper')
    assert.equal(d.topProducts[0].name, 'Wool Coat')
    assert.equal(d.topProducts[0].units, 3)
    assert.equal(d.revenueByCategory[0].category, 'Women')
    assert.ok(!JSON.stringify(d).includes('password'))
  })

  it('validates the range', async () => {
    await api().get('/api/admin/stats?days=2').set(auth(s.admin)).expect(400)
  })
})

/* ═══════════════ Products ═══════════════ */

describe('Product management', () => {
  it('lists products with stock status, search and filters', async () => {
    const all = await api().get('/api/admin/products?sort=stock-asc').set(auth(s.admin)).expect(200)
    assert.deepEqual(all.body.data.map((p) => [p.name, p.stockStatus]), [['Cotton Tee', 'out'], ['Wool Coat', 'low']])
    assert.equal((await api().get('/api/admin/products?stock=out').set(auth(s.admin))).body.data.length, 1)
    assert.equal((await api().get('/api/admin/products?q=wool').set(auth(s.admin))).body.data[0].name, 'Wool Coat')
    assert.equal((await api().get('/api/admin/products?category=men').set(auth(s.admin))).body.data[0].name, 'Cotton Tee')
    await api().get('/api/admin/products?stock=maybe').set(auth(s.admin)).expect(400)
  })

  it('uploads real images and returns public URLs', async () => {
    const res = await api().post('/api/admin/uploads').set(auth(s.admin)).attach('images', PNG, { filename: 'look.png', contentType: 'image/png' }).expect(201)
    const url = res.body.data[0].url
    s.uploaded.push(url)
    assert.match(url, /\/uploads\/products\/[0-9a-f-]{36}\.png$/)
    const served = await api().get(new URL(url).pathname).expect(200)
    assert.equal(served.headers['content-type'], 'image/png')
    s.imageUrl = url
  })

  it('rejects disguised and unsupported files', async () => {
    const fake = Buffer.from('<script>alert(1)</script>')
    const disguised = await api().post('/api/admin/uploads').set(auth(s.admin)).attach('images', fake, { filename: 'evil.jpg', contentType: 'image/jpeg' }).expect(400)
    assert.match(disguised.body.message, /not a valid image/)
    await api().post('/api/admin/uploads').set(auth(s.admin)).attach('images', fake, { filename: 'x.svg', contentType: 'image/svg+xml' }).expect(400)
    await api().post('/api/admin/uploads').set(auth(s.admin)).expect(400)
  })

  it('creates a product with an uploaded image, sizes, colours, stock and a discount', async () => {
    const res = await api()
      .post('/api/products')
      .set(auth(s.admin))
      .send({
        name: 'Silk Slip Dress',
        description: 'Bias-cut silk with adjustable straps.',
        price: 240,
        discountPrice: 199,
        category: 'women',
        subcategory: 'dresses',
        images: [{ url: s.imageUrl, alt: 'Silk slip dress' }],
        sizes: ['XS', 'S', 'M'],
        colors: [{ name: 'Champagne', hex: '#e8d8b8' }],
        stock: [{ size: 'XS', quantity: 4 }, { size: 'S', quantity: 6 }, { size: 'M', quantity: 0 }],
        isNewArrival: true,
      })
      .expect(201)
    s.dress = res.body.data
    assert.equal(s.dress.finalPrice, 199)
    assert.equal(s.dress.discountPercent, 17)
    assert.equal((await Product.findById(s.dress.id)).images[0].url, s.imageUrl, 'saved in MongoDB')
  })

  it('edits price, discount, sizes and colours', async () => {
    const res = await api()
      .put(`/api/products/${s.dress.id}`)
      .set(auth(s.admin))
      .send({ price: 260, discountPrice: null, sizes: ['XS', 'S', 'M', 'L'], colors: [{ name: 'Champagne', hex: '#e8d8b8' }, { name: 'Black', hex: '#111111' }] })
      .expect(200)
    assert.equal(res.body.data.finalPrice, 260)
    assert.deepEqual(res.body.data.stock.map((x) => [x.size, x.quantity]), [['XS', 4], ['S', 6], ['M', 0], ['L', 0]])
    assert.equal(res.body.data.colors.length, 2)
  })

  it('deletes a product (and it disappears from MongoDB)', async () => {
    const file = path.join(UPLOAD_ROOT, new URL(s.imageUrl).pathname.replace('/uploads/', ''))
    await fs.access(file) // exists before
    await api().delete(`/api/products/${s.dress.id}`).set(auth(s.admin)).expect(200)
    assert.equal(await Product.exists({ _id: s.dress.id }), null)
    await assert.rejects(fs.access(file), 'its uploaded image is removed from disk too')
  })
})

/* ═══════════════ Inventory ═══════════════ */

describe('Inventory', () => {
  it('sets stock per size and clears the low-stock state', async () => {
    const res = await api().patch(`/api/admin/products/${s.coat._id}/stock`).set(auth(s.admin)).send({ stock: [{ size: 'S', quantity: 12 }] }).expect(200)
    assert.equal(res.body.data.totalStock, 22 - 3) // M had 10, 3 sold → 7; S now 12
    const list = await api().get('/api/admin/products?stock=low').set(auth(s.admin)).expect(200)
    assert.deepEqual(list.body.data.map((p) => p.name), ['Cotton Tee'])
  })

  it('rejects unknown sizes and negative or fractional quantities', async () => {
    await api().patch(`/api/admin/products/${s.coat._id}/stock`).set(auth(s.admin)).send({ stock: [{ size: 'XXL', quantity: 1 }] }).expect(400)
    await api().patch(`/api/admin/products/${s.coat._id}/stock`).set(auth(s.admin)).send({ stock: [{ size: 'S', quantity: -1 }] }).expect(400)
    await api().patch(`/api/admin/products/${s.coat._id}/stock`).set(auth(s.admin)).send({ stock: [{ size: 'S', quantity: 1.5 }] }).expect(400)
    await api().patch(`/api/admin/products/${new mongoose.Types.ObjectId()}/stock`).set(auth(s.admin)).send({ stock: [{ size: 'S', quantity: 1 }] }).expect(404)
  })

  it('restocked items can be bought again on the storefront', async () => {
    await api().patch(`/api/admin/products/${s.tee._id}/stock`).set(auth(s.admin)).send({ stock: [{ size: 'M', quantity: 5 }] }).expect(200)
    await api().post('/api/cart').set(auth(s.customer)).send({ productId: String(s.tee._id), size: 'M', color: 'Black' }).expect(201)
    await api().delete('/api/cart').set(auth(s.customer))
  })
})

/* ═══════════════ Categories ═══════════════ */

describe('Category management', () => {
  it('lists all categories with counts (including inactive)', async () => {
    await Category.create({ name: 'Archive', slug: 'archive', isActive: false })
    const res = await api().get('/api/admin/categories').set(auth(s.admin)).expect(200)
    assert.deepEqual(res.body.data.map((c) => [c.slug, c.productCount]), [['archive', 0], ['women', 1], ['men', 1]])
    const publicList = await api().get('/api/categories').expect(200)
    assert.ok(!publicList.body.data.some((c) => c.slug === 'archive'), 'inactive hidden from shoppers')
  })

  it('creates, edits (slug follows name) and validates', async () => {
    const created = await api().post('/api/categories').set(auth(s.admin)).send({ name: 'Kids' }).expect(201)
    const res = await api().put(`/api/categories/${created.body.data.id}`).set(auth(s.admin)).send({ name: 'Kids & Teens', description: 'Mini-me', isActive: false }).expect(200)
    assert.equal(res.body.data.slug, 'kids-teens')
    assert.equal(res.body.data.isActive, false)
    await api().put(`/api/categories/${created.body.data.id}`).set(auth(s.admin)).send({ name: 'Women' }).expect(409)
    await api().put(`/api/categories/${created.body.data.id}`).set(auth(s.admin)).send({ name: 'K' }).expect(400)
    s.kids = created.body.data.id
  })

  it('refuses to delete a category that still has products; deletes an empty one', async () => {
    const busy = await api().delete(`/api/categories/${s.women._id}`).set(auth(s.admin)).expect(409)
    assert.match(busy.body.message, /1 product/)
    await api().delete(`/api/categories/${s.kids}`).set(auth(s.admin)).expect(200)
    assert.equal(await Category.exists({ _id: s.kids }), null)
    await api().delete(`/api/categories/${s.kids}`).set(auth(s.admin)).expect(404)
  })
})

/* ═══════════════ Orders ═══════════════ */

describe('Order management', () => {
  it('lists all orders with customer names, search and filters', async () => {
    const all = await api().get('/api/admin/orders').set(auth(s.admin)).expect(200)
    assert.equal(all.body.meta.total, 2)
    assert.equal(all.body.data[0].user.name, 'Grace Hopper')
    assert.equal((await api().get(`/api/admin/orders?q=${s.order1.orderNumber}`).set(auth(s.admin))).body.data.length, 1)
    assert.equal((await api().get('/api/admin/orders?q=grace').set(auth(s.admin))).body.data.length, 2)
    assert.equal((await api().get('/api/admin/orders?q=nobody').set(auth(s.admin))).body.data.length, 0)
    assert.equal((await api().get('/api/admin/orders?paymentMethod=cod&status=confirmed').set(auth(s.admin))).body.data.length, 2)
    const today = new Date().toISOString().slice(0, 10)
    assert.equal((await api().get(`/api/admin/orders?from=${today}&to=${today}`).set(auth(s.admin))).body.data.length, 2)
    assert.equal((await api().get('/api/admin/orders?to=2000-01-01').set(auth(s.admin))).body.data.length, 0)
    await api().get('/api/admin/orders?from=yesterday').set(auth(s.admin)).expect(400)
  })

  it('shows order details and moves an order through its statuses', async () => {
    const detail = await api().get(`/api/admin/orders/${s.order1.id}`).set(auth(s.admin)).expect(200)
    assert.equal(detail.body.data.user.email, 'grace@example.com')
    await api().patch(`/api/orders/${s.order1.id}/status`).set(auth(s.admin)).send({ status: 'processing', note: 'Packed' }).expect(200)
    const shipped = await api().patch(`/api/orders/${s.order1.id}/status`).set(auth(s.admin)).send({ status: 'shipped' }).expect(200)
    assert.equal(shipped.body.data.statusHistory.at(-1).status, 'shipped')
    assert.equal((await Order.findById(s.order1.id)).status, 'shipped', 'persisted')
  })

  it('cancels an order (restocking it) and refuses illegal transitions', async () => {
    const before = (await Product.findById(s.coat._id)).stockFor('M')
    await api().post(`/api/orders/${s.order2.id}/cancel`).set(auth(s.admin)).send({ reason: 'Customer called' }).expect(200)
    assert.equal((await Product.findById(s.coat._id)).stockFor('M'), before + 1)
    await api().patch(`/api/orders/${s.order2.id}/status`).set(auth(s.admin)).send({ status: 'shipped' }).expect(409)
    await api().patch(`/api/orders/${s.order1.id}/status`).set(auth(s.admin)).send({ status: 'teleported' }).expect(400)
  })
})

/* ═══════════════ Customers ═══════════════ */

describe('Customer management', () => {
  it('lists customers with order stats and no sensitive fields', async () => {
    const res = await api().get('/api/admin/customers?sort=spent').set(auth(s.admin)).expect(200)
    assert.equal(res.body.meta.total, 2)
    const grace = res.body.data[0]
    assert.equal(grace.name, 'Grace Hopper')
    assert.equal(grace.orderCount, 2)
    assert.equal(grace.totalSpent, 600, 'cancelled orders excluded')
    const text = JSON.stringify(res.body)
    for (const secret of ['password', 'passwordChangedAt', 'line1', '703 555']) assert.ok(!text.includes(secret), `must not expose ${secret}`)
  })

  it('searches customers', async () => {
    assert.deepEqual((await api().get('/api/admin/customers?q=alan').set(auth(s.admin))).body.data.map((c) => c.name), ['Alan Turing'])
  })

  it('shows a customer with masked phone, city/country only and order history', async () => {
    const res = await api().get(`/api/admin/customers/${s.customerId}`).set(auth(s.admin)).expect(200)
    const { customer, stats, orders } = res.body.data
    assert.equal(customer.phone, '•••• 0100')
    assert.equal(customer.location, 'Arlington, United States')
    assert.equal(stats.orderCount, 2)
    assert.equal(stats.cancelledOrders, 1)
    assert.equal(orders.length, 2)
    assert.ok(!JSON.stringify(res.body).includes('Navy Yard'), 'no street address')
  })

  it('does not treat admins as customers (404) and validates ids (400)', async () => {
    const adminUser = await User.findOne({ role: 'admin' })
    await api().get(`/api/admin/customers/${adminUser._id}`).set(auth(s.admin)).expect(404)
    await api().get('/api/admin/customers/not-an-id').set(auth(s.admin)).expect(400)
  })
})
