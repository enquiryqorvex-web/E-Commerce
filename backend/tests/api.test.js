/**
 * End-to-end API tests against a real MongoDB (MONGO_URI_TEST, default
 * mongodb://127.0.0.1:27017/vogue_test). The test database is wiped first.
 *
 *   npm test
 */
process.env.NODE_ENV = 'test'
process.env.STORE_CURRENCY = 'USD' // amounts below are in dollars

import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'

const { config } = await import('../src/config/env.js')
const { connectDB, disconnectDB, dbState } = await import('../src/config/db.js')
const { createApp } = await import('../src/app.js')
const { User } = await import('../src/models/User.js')
const { Category } = await import('../src/models/Category.js')
const { Product } = await import('../src/models/Product.js')

const app = createApp()
const api = () => request(app)

const state = {}
const auth = (token) => ({ Authorization: `Bearer ${token}` })

/** Fails loudly if any response body contains a password field or hash. */
const assertNoSecrets = (res) => {
  const text = JSON.stringify(res.body)
  assert.ok(!/"password"/.test(text), 'response must not include a password field')
  assert.ok(!/\$2[aby]\$\d{2}\$/.test(text), 'response must not include a bcrypt hash')
}

const ADDRESS = {
  fullName: 'Ada Lovelace',
  line1: '12 Analytical Row',
  city: 'London',
  postalCode: 'EC1A 1BB',
  country: 'United Kingdom',
  phone: '+44 20 7946 0000',
}

before(async () => {
  assert.match(config.mongoUri, /test/i, 'Refusing to run: MONGO_URI_TEST must point to a test database')
  await connectDB()
  await mongoose.connection.dropDatabase()
  await Promise.all([User.init(), Product.init(), Category.init()])

  const [women, men] = await Category.insertMany([
    { name: 'Women', slug: 'women' },
    { name: 'Men', slug: 'men' },
  ])
  state.categories = { women, men }

  const base = {
    images: [{ url: 'https://images.unsplash.com/photo-1', alt: 'x' }],
    colors: [{ name: 'Black', hex: '#111111' }, { name: 'Ivory', hex: '#f3eee4' }],
  }
  const [dress, coat, tee] = await Product.create([
    { ...base, name: 'Test Wrap Dress', description: 'A lovely test dress for testing.', price: 120, category: women._id, subcategory: 'dresses', sizes: ['S', 'M'], stock: [{ size: 'S', quantity: 5 }, { size: 'M', quantity: 0 }], isNewArrival: true },
    { ...base, name: 'Test Wool Coat', description: 'A warm test coat for testing.', price: 300, discountPrice: 240, category: women._id, subcategory: 'outerwear', sizes: ['M'], stock: [{ size: 'M', quantity: 2 }], isFeatured: true },
    { ...base, name: 'Test Cotton Tee', description: 'An everyday test tee for testing.', price: 30, category: men._id, subcategory: 'tops', sizes: ['M', 'L'], stock: [{ size: 'M', quantity: 20 }, { size: 'L', quantity: 20 }], colors: [{ name: 'White', hex: '#ffffff' }] },
  ])
  state.products = { dress, coat, tee }

  const admin = await User.create({ name: 'Admin', email: 'admin@test.local', password: 'Admin12345', role: 'admin' })
  state.adminToken = (await api().post('/api/auth/admin/login').send({ identifier: 'admin@test.local', password: 'Admin12345' })).body.data.token
  state.adminId = admin._id
})

after(async () => {
  await mongoose.connection.dropDatabase()
  await disconnectDB()
})

/* ═══════════════ Infrastructure ═══════════════ */

describe('Infrastructure', () => {
  it('connects to MongoDB', () => {
    assert.equal(dbState(), 'connected')
  })

  it('GET /api/health reports the database as connected', async () => {
    const res = await api().get('/api/health').expect(200)
    assert.equal(res.body.data.database, 'connected')
  })

  it('returns JSON 404 for unknown routes', async () => {
    const res = await api().get('/api/does-not-exist').expect(404)
    assert.equal(res.body.success, false)
  })

  it('rejects malformed JSON with 400', async () => {
    const res = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":').expect(400)
    assert.match(res.body.message, /malformed json/i)
  })

  it('sets security headers and hides x-powered-by', async () => {
    const res = await api().get('/api/health')
    assert.equal(res.headers['x-powered-by'], undefined)
    assert.equal(res.headers['x-content-type-options'], 'nosniff')
  })

  it('allows the configured client origin via CORS', async () => {
    const res = await api().get('/api/health').set('Origin', config.clientUrls[0]).expect(200)
    assert.equal(res.headers['access-control-allow-origin'], config.clientUrls[0])
  })

  it('blocks other origins via CORS', async () => {
    await api().get('/api/health').set('Origin', 'https://evil.example').expect(403)
  })
})

/* ═══════════════ Auth ═══════════════ */

describe('Auth', () => {
  it('registers a customer (201) with a token and no password', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Ada Lovelace', email: 'Ada@Example.com', username: 'Ada.Lovelace', password: 'Secret123' })
      .expect(201)
    assert.ok(res.body.data.token)
    assert.equal(res.body.data.user.email, 'ada@example.com')
    assert.equal(res.body.data.user.username, 'ada.lovelace')
    assert.equal(res.body.data.user.role, 'user')
    assertNoSecrets(res)
    state.token = res.body.data.token
    state.userId = res.body.data.user.id
  })

  it('stores the password as a bcrypt hash', async () => {
    const user = await User.findOne({ email: 'ada@example.com' }).select('+password')
    assert.match(user.password, /^\$2[aby]\$12\$/)
  })

  it('rejects attempts to self-assign the admin role (400)', async () => {
    await api()
      .post('/api/auth/register')
      .send({ name: 'Mallory', email: 'mallory@example.com', username: 'mallory', password: 'Secret123', role: 'admin' })
      .expect(400)
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Mallory', email: 'mallory@example.com', username: 'mallory', password: 'Secret123' })
      .expect(201)
    assert.equal(res.body.data.user.role, 'user')
    state.otherToken = res.body.data.token
  })

  it('rejects a duplicate username (409)', async () => {
    const res = await api().post('/api/auth/register').send({ name: 'Ada Two', email: 'ada2@example.com', username: 'ada.lovelace', password: 'Secret123' }).expect(409)
    assert.equal(res.body.errors[0].field, 'username')
  })

  it('rejects a duplicate email (409)', async () => {
    await api().post('/api/auth/register').send({ name: 'Ada', email: 'ada@example.com', username: 'ada_other', password: 'Secret123' }).expect(409)
  })

  it('validates registration fields (400 with field errors)', async () => {
    const res = await api().post('/api/auth/register').send({ name: 'A', email: 'nope', username: 'x!', password: 'short' }).expect(400)
    const fields = res.body.errors.map((e) => e.field)
    assert.deepEqual(fields.sort(), ['email', 'name', 'password', 'username'])
  })

  it('requires a number in the password', async () => {
    const res = await api().post('/api/auth/register').send({ name: 'Bob', email: 'bob@example.com', username: 'bob', password: 'lettersonly' }).expect(400)
    assert.match(res.body.errors[0].message, /number/)
  })

  it('logs in with valid credentials', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'ada@example.com', password: 'Secret123' }).expect(200)
    assert.ok(res.body.data.token)
    assertNoSecrets(res)
  })

  it('rejects a wrong password and an unknown email with the same 401 message', async () => {
    const a = await api().post('/api/auth/login').send({ email: 'ada@example.com', password: 'Wrong1234' }).expect(401)
    const b = await api().post('/api/auth/login').send({ email: 'ghost@example.com', password: 'Wrong1234' }).expect(401)
    assert.equal(a.body.message, b.body.message)
  })

  it('blocks NoSQL operator injection on login', async () => {
    await api().post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } }).expect(400)
  })

  it('GET /api/auth/me returns the current user', async () => {
    const res = await api().get('/api/auth/me').set(auth(state.token)).expect(200)
    assert.equal(res.body.data.user.email, 'ada@example.com')
    assertNoSecrets(res)
  })

  it('GET /api/auth/me without a token → 401', async () => {
    await api().get('/api/auth/me').expect(401)
  })

  it('GET /api/auth/me with a forged token → 401', async () => {
    const forged = jwt.sign({ sub: state.userId }, 'not-the-real-secret-not-the-real-secret')
    await api().get('/api/auth/me').set(auth(forged)).expect(401)
  })

  it('GET /api/auth/me with an expired token → 401 with a clear message', async () => {
    const expired = jwt.sign({ sub: state.userId }, config.jwtSecret, { expiresIn: -10 })
    const res = await api().get('/api/auth/me').set(auth(expired)).expect(401)
    assert.match(res.body.message, /expired/i)
  })

  it('a token for a deleted account → 401', async () => {
    const ghost = await User.create({ name: 'Ghost', email: 'ghost2@example.com', password: 'Secret123' })
    const token = jwt.sign({ sub: String(ghost._id) }, config.jwtSecret)
    await ghost.deleteOne()
    await api().get('/api/auth/me').set(auth(token)).expect(401)
  })
})

/* ═══════════════ Products ═══════════════ */

describe('Products', () => {
  it('lists products with pagination meta', async () => {
    const res = await api().get('/api/products').expect(200)
    assert.equal(res.body.data.length, 3)
    assert.deepEqual(res.body.meta, { page: 1, limit: 24, total: 3, pages: 1 })
    assert.equal(res.body.data[0].category.slug !== undefined, true)
  })

  it('exposes derived pricing and stock fields', async () => {
    const res = await api().get(`/api/products/${state.products.coat.slug}`).expect(200)
    const p = res.body.data
    assert.equal(p.finalPrice, 240)
    assert.equal(p.discountPercent, 20)
    assert.equal(p.totalStock, 2)
    assert.equal(p.inStock, true)
  })

  it('filters by category, type, colour and price', async () => {
    const byCat = await api().get('/api/products?category=men').expect(200)
    assert.deepEqual(byCat.body.data.map((p) => p.name), ['Test Cotton Tee'])

    const byType = await api().get('/api/products?type=outerwear').expect(200)
    assert.deepEqual(byType.body.data.map((p) => p.name), ['Test Wool Coat'])

    const byColor = await api().get('/api/products?color=white').expect(200)
    assert.deepEqual(byColor.body.data.map((p) => p.name), ['Test Cotton Tee'])

    const byPrice = await api().get('/api/products?minPrice=100&maxPrice=250').expect(200)
    assert.deepEqual(byPrice.body.data.map((p) => p.name).sort(), ['Test Wool Coat', 'Test Wrap Dress'])
  })

  it('size filter only returns products in stock in that size', async () => {
    const res = await api().get('/api/products?size=M').expect(200)
    // The dress has size M but 0 units
    assert.deepEqual(res.body.data.map((p) => p.name).sort(), ['Test Cotton Tee', 'Test Wool Coat'])
  })

  it('searches by name (multi-word, plural-tolerant)', async () => {
    const res = await api().get('/api/products?q=wool%20coats').expect(200)
    assert.deepEqual(res.body.data.map((p) => p.name), ['Test Wool Coat'])
    const none = await api().get('/api/products?q=zzzz').expect(200)
    assert.equal(none.body.data.length, 0)
  })

  it('filters by flags (onSale, isNew, featured)', async () => {
    assert.deepEqual((await api().get('/api/products?onSale=true')).body.data.map((p) => p.name), ['Test Wool Coat'])
    assert.deepEqual((await api().get('/api/products?isNew=true')).body.data.map((p) => p.name), ['Test Wrap Dress'])
    assert.deepEqual((await api().get('/api/products?featured=true')).body.data.map((p) => p.name), ['Test Wool Coat'])
  })

  it('sorts by price and paginates', async () => {
    const asc = await api().get('/api/products?sort=price-asc').expect(200)
    assert.deepEqual(asc.body.data.map((p) => p.finalPrice), [30, 120, 240])
    const page2 = await api().get('/api/products?sort=price-desc&limit=2&page=2').expect(200)
    assert.deepEqual(page2.body.data.map((p) => p.finalPrice), [30])
    assert.equal(page2.body.meta.pages, 2)
  })

  it('rejects invalid query params (400)', async () => {
    await api().get('/api/products?sort=cheapest').expect(400)
    await api().get('/api/products?limit=500').expect(400)
    await api().get('/api/products?minPrice=-5').expect(400)
  })

  it('gets a product by id and by slug', async () => {
    await api().get(`/api/products/${state.products.tee._id}`).expect(200)
    const res = await api().get('/api/products/test-cotton-tee').expect(200)
    assert.equal(res.body.data.name, 'Test Cotton Tee')
  })

  it('returns 404 for unknown products and 400 for malformed ids', async () => {
    await api().get(`/api/products/${new mongoose.Types.ObjectId()}`).expect(404)
    await api().get('/api/products/not%20a%20slug!').expect(400)
  })

  const newProduct = () => ({
    name: 'Admin Linen Shirt',
    description: 'Breathable linen shirt created by an admin.',
    price: 90,
    discountPrice: 70,
    category: 'men',
    subcategory: 'shirts',
    images: [{ url: 'https://images.unsplash.com/photo-2', alt: 'Linen shirt' }],
    sizes: ['S', 'M'],
    colors: [{ name: 'Sand', hex: '#d9cbb6' }],
    stock: [{ size: 'S', quantity: 3 }, { size: 'M', quantity: 4 }],
    isNewArrival: true,
  })

  it('POST /api/products requires authentication (401)', async () => {
    await api().post('/api/products').send(newProduct()).expect(401)
  })

  it('POST /api/products requires admin (403 for customers)', async () => {
    await api().post('/api/products').set(auth(state.token)).send(newProduct()).expect(403)
  })

  it('admin creates a product (201) with slug and finalPrice', async () => {
    const res = await api().post('/api/products').set(auth(state.adminToken)).send(newProduct()).expect(201)
    assert.equal(res.body.data.slug, 'admin-linen-shirt')
    assert.equal(res.body.data.finalPrice, 70)
    assert.equal(res.body.data.category.slug, 'men')
    state.createdId = res.body.data.id
  })

  it('a duplicate name gets a unique slug', async () => {
    const res = await api().post('/api/products').set(auth(state.adminToken)).send(newProduct()).expect(201)
    assert.equal(res.body.data.slug, 'admin-linen-shirt-2')
    state.duplicateId = res.body.data.id
  })

  it('validates product payloads (400)', async () => {
    const bad = { ...newProduct(), price: -1, images: [], colors: [{ name: 'X', hex: 'red' }] }
    const res = await api().post('/api/products').set(auth(state.adminToken)).send(bad).expect(400)
    const fields = res.body.errors.map((e) => e.field)
    assert.ok(fields.includes('price') && fields.includes('images'))
  })

  it('rejects a discount price ≥ price', async () => {
    await api().post('/api/products').set(auth(state.adminToken)).send({ ...newProduct(), discountPrice: 95 }).expect(400)
  })

  it('rejects an unknown category', async () => {
    const res = await api().post('/api/products').set(auth(state.adminToken)).send({ ...newProduct(), category: 'aliens' }).expect(400)
    assert.equal(res.body.errors[0].field, 'category')
  })

  it('admin updates a product (partial)', async () => {
    const res = await api().put(`/api/products/${state.createdId}`).set(auth(state.adminToken)).send({ price: 100, discountPrice: null }).expect(200)
    assert.equal(res.body.data.finalPrice, 100)
    assert.equal(res.body.data.discountPrice, null)
  })

  it('update cannot make price lower than the existing discount', async () => {
    await api().put(`/api/products/${state.products.coat._id}`).set(auth(state.adminToken)).send({ price: 200 }).expect(400)
  })

  it('customers cannot update or delete products (403)', async () => {
    await api().put(`/api/products/${state.createdId}`).set(auth(state.token)).send({ price: 1 }).expect(403)
    await api().delete(`/api/products/${state.createdId}`).set(auth(state.token)).expect(403)
  })

  it('admin deletes a product; it then 404s', async () => {
    await api().delete(`/api/products/${state.duplicateId}`).set(auth(state.adminToken)).expect(200)
    await api().get(`/api/products/${state.duplicateId}`).expect(404)
    await api().delete(`/api/products/${state.duplicateId}`).set(auth(state.adminToken)).expect(404)
  })
})

/* ═══════════════ Categories ═══════════════ */

describe('Categories', () => {
  it('lists categories with product counts', async () => {
    const res = await api().get('/api/categories').expect(200)
    const men = res.body.data.find((c) => c.slug === 'men')
    assert.equal(men.productCount, 2) // tee + admin shirt
  })

  it('admin creates a category (201) with a generated slug', async () => {
    const res = await api().post('/api/categories').set(auth(state.adminToken)).send({ name: 'Kids & Teens' }).expect(201)
    assert.equal(res.body.data.slug, 'kids-teens')
  })

  it('rejects duplicates (409), invalid input (400), customers (403), guests (401)', async () => {
    await api().post('/api/categories').set(auth(state.adminToken)).send({ name: 'Kids & Teens' }).expect(409)
    await api().post('/api/categories').set(auth(state.adminToken)).send({ name: 'K' }).expect(400)
    await api().post('/api/categories').set(auth(state.token)).send({ name: 'Shoes' }).expect(403)
    await api().post('/api/categories').send({ name: 'Shoes' }).expect(401)
  })
})

/* ═══════════════ Cart ═══════════════ */

describe('Cart', () => {
  it('requires authentication (401)', async () => {
    await api().get('/api/cart').expect(401)
    await api().post('/api/cart').send({}).expect(401)
  })

  it('starts empty', async () => {
    const res = await api().get('/api/cart').set(auth(state.token)).expect(200)
    assert.deepEqual(res.body.data.items, [])
    assert.equal(res.body.data.totalPrice, 0)
  })

  it('adds an item (201) and merges identical lines (200)', async () => {
    const add = { productId: String(state.products.tee._id), size: 'M', color: 'White', quantity: 2 }
    const first = await api().post('/api/cart').set(auth(state.token)).send(add).expect(201)
    assert.equal(first.body.data.items[0].quantity, 2)
    const second = await api().post('/api/cart').set(auth(state.token)).send({ ...add, quantity: 1 }).expect(200)
    assert.equal(second.body.data.items.length, 1)
    assert.equal(second.body.data.items[0].quantity, 3)
    state.teeItemId = second.body.data.items[0].id
  })

  it('computes totals server-side with shipping under $150', async () => {
    const res = await api().get('/api/cart').set(auth(state.token)).expect(200)
    assert.equal(res.body.data.itemsPrice, 90)
    assert.equal(res.body.data.shippingPrice, 8)
    assert.equal(res.body.data.totalPrice, 98)
  })

  it('validates size, colour, product and ids', async () => {
    const tee = String(state.products.tee._id)
    await api().post('/api/cart').set(auth(state.token)).send({ productId: tee, size: 'XXL', color: 'White' }).expect(400)
    await api().post('/api/cart').set(auth(state.token)).send({ productId: tee, size: 'M', color: 'Purple' }).expect(400)
    await api().post('/api/cart').set(auth(state.token)).send({ productId: String(new mongoose.Types.ObjectId()), size: 'M', color: 'White' }).expect(404)
    await api().post('/api/cart').set(auth(state.token)).send({ productId: 'abc', size: 'M', color: 'White' }).expect(400)
    await api().post('/api/cart').set(auth(state.token)).send({ productId: tee, size: 'M', color: 'White', quantity: 0 }).expect(400)
  })

  it('refuses more than the available stock', async () => {
    const coat = String(state.products.coat._id)
    await api().post('/api/cart').set(auth(state.token)).send({ productId: coat, size: 'M', color: 'Black', quantity: 3 }).expect(400)
    const sold = await api().post('/api/cart').set(auth(state.token)).send({ productId: String(state.products.dress._id), size: 'M', color: 'Black' }).expect(400)
    assert.match(sold.body.message, /out of stock/i)
  })

  it('updates a line quantity and enforces stock on update', async () => {
    const res = await api().put(`/api/cart/${state.teeItemId}`).set(auth(state.token)).send({ quantity: 5 }).expect(200)
    assert.equal(res.body.data.items[0].quantity, 5)
    const coat = await api().post('/api/cart').set(auth(state.token)).send({ productId: String(state.products.coat._id), size: 'M', color: 'Black', quantity: 1 }).expect(201)
    const coatLine = coat.body.data.items.find((i) => i.product.name === 'Test Wool Coat')
    await api().put(`/api/cart/${coatLine.id}`).set(auth(state.token)).send({ quantity: 3 }).expect(400)
    state.coatItemId = coatLine.id
  })

  it('404s for unknown items and 400 for malformed ids', async () => {
    await api().put(`/api/cart/${new mongoose.Types.ObjectId()}`).set(auth(state.token)).send({ quantity: 1 }).expect(404)
    await api().delete('/api/cart/not-an-id').set(auth(state.token)).expect(400)
  })

  it('removes a line', async () => {
    const res = await api().delete(`/api/cart/${state.coatItemId}`).set(auth(state.token)).expect(200)
    assert.equal(res.body.data.items.length, 1)
  })

  it('merges a guest bag, skipping invalid lines and capping to stock', async () => {
    const res = await api()
      .post('/api/cart/merge')
      .set(auth(state.otherToken))
      .send({
        items: [
          { productId: String(state.products.coat._id), size: 'M', color: 'Ivory', quantity: 9 }, // capped to 2
          { productId: String(state.products.dress._id), size: 'M', color: 'Black', quantity: 1 }, // sold out
          { productId: String(new mongoose.Types.ObjectId()), size: 'M', color: 'Black', quantity: 1 }, // missing
        ],
      })
      .expect(200)
    assert.equal(res.body.data.items.length, 1)
    assert.equal(res.body.data.items[0].quantity, 2)
    assert.equal(res.body.data.skipped.length, 2)
  })

  it('clears the cart', async () => {
    const res = await api().delete('/api/cart').set(auth(state.otherToken)).expect(200)
    assert.equal(res.body.data.items.length, 0)
  })

  it('carts are private to each user', async () => {
    const res = await api().put(`/api/cart/${state.teeItemId}`).set(auth(state.otherToken)).send({ quantity: 1 }).expect(404)
    assert.equal(res.body.success, false)
  })
})

/* ═══════════════ Wishlist ═══════════════ */

describe('Wishlist', () => {
  it('requires authentication (401)', async () => {
    await api().get('/api/wishlist').expect(401)
  })

  it('adds products (idempotent) and lists them', async () => {
    await api().post('/api/wishlist').set(auth(state.token)).send({ productId: String(state.products.dress._id) }).expect(201)
    await api().post('/api/wishlist').set(auth(state.token)).send({ productId: String(state.products.dress._id) }).expect(201)
    const res = await api().get('/api/wishlist').set(auth(state.token)).expect(200)
    assert.equal(res.body.data.products.length, 1)
    assert.equal(res.body.data.products[0].name, 'Test Wrap Dress')
  })

  it('validates the product id (400) and existence (404)', async () => {
    await api().post('/api/wishlist').set(auth(state.token)).send({ productId: 'x' }).expect(400)
    await api().post('/api/wishlist').set(auth(state.token)).send({ productId: String(new mongoose.Types.ObjectId()) }).expect(404)
  })

  it('removes a product; removing again → 404', async () => {
    const res = await api().delete(`/api/wishlist/${state.products.dress._id}`).set(auth(state.token)).expect(200)
    assert.equal(res.body.data.products.length, 0)
    await api().delete(`/api/wishlist/${state.products.dress._id}`).set(auth(state.token)).expect(404)
  })

  it('deleting a product removes it from wishlists', async () => {
    await api().post('/api/wishlist').set(auth(state.token)).send({ productId: state.createdId }).expect(201)
    await api().delete(`/api/products/${state.createdId}`).set(auth(state.adminToken)).expect(200)
    const res = await api().get('/api/wishlist').set(auth(state.token)).expect(200)
    assert.equal(res.body.data.products.length, 0)
  })
})

/* ═══════════════ Orders ═══════════════ */

describe('Orders', () => {
  it('requires authentication (401)', async () => {
    await api().get('/api/orders').expect(401)
    await api().post('/api/orders').send({ shippingAddress: ADDRESS }).expect(401)
  })

  it('rejects an empty cart (400)', async () => {
    const res = await api().post('/api/orders').set(auth(state.otherToken)).send({ shippingAddress: ADDRESS }).expect(400)
    assert.match(res.body.message, /empty/i)
  })

  it('validates the shipping address (400)', async () => {
    const res = await api().post('/api/orders').set(auth(state.token)).send({ shippingAddress: { ...ADDRESS, postalCode: '!', phone: 'abc' } }).expect(400)
    const fields = res.body.errors.map((e) => e.field)
    assert.ok(fields.includes('shippingAddress.postalCode') && fields.includes('shippingAddress.phone'))
  })

  it('places an order: server prices, stock decremented, cart cleared', async () => {
    // Cart: 5 × tee ($30) = $150 → free shipping
    const res = await api().post('/api/orders').set(auth(state.token)).send({ shippingAddress: ADDRESS, notes: 'Leave with concierge' }).expect(201)
    const order = res.body.data
    assert.match(order.orderNumber, /^AV-\d{6}-[A-Z0-9]{5}$/)
    assert.equal(order.itemsPrice, 150)
    assert.equal(order.shippingPrice, 0)
    assert.equal(order.totalPrice, 150)
    assert.equal(order.status, 'confirmed', 'cash-on-delivery orders are confirmed immediately')
    assert.equal(order.paymentStatus, 'unpaid', 'never paid until cash is collected')
    assert.deepEqual(order.statusHistory.map((h) => h.status), ['pending', 'confirmed'])
    assert.equal(order.items[0].quantity, 5)
    state.orderId = order.id

    const tee = await Product.findById(state.products.tee._id)
    assert.equal(tee.stockFor('M'), 15)
    const cart = await api().get('/api/cart').set(auth(state.token)).expect(200)
    assert.equal(cart.body.data.items.length, 0)
  })

  it('rejects an order if stock ran out after adding to cart (409) without touching stock', async () => {
    await api().post('/api/cart').set(auth(state.otherToken)).send({ productId: String(state.products.tee._id), size: 'L', color: 'White', quantity: 2 }).expect(201)
    await api().post('/api/cart').set(auth(state.otherToken)).send({ productId: String(state.products.coat._id), size: 'M', color: 'Black', quantity: 2 }).expect(201)
    // Someone else buys the coats in the meantime
    await Product.updateOne({ _id: state.products.coat._id, 'stock.size': 'M' }, { $set: { 'stock.$.quantity': 1 } })

    const res = await api().post('/api/orders').set(auth(state.otherToken)).send({ shippingAddress: ADDRESS }).expect(409)
    assert.match(res.body.message, /Only 1/)
    const tee = await Product.findById(state.products.tee._id)
    assert.equal(tee.stockFor('L'), 20, 'reserved tee stock must be released')
  })

  it('lists only the signed-in user’s orders', async () => {
    const mine = await api().get('/api/orders').set(auth(state.token)).expect(200)
    assert.equal(mine.body.data.length, 1)
    const other = await api().get('/api/orders?all=true').set(auth(state.otherToken)).expect(200)
    assert.equal(other.body.data.length, 0, 'customers cannot use ?all=true')
  })

  it('gets an order by id (owner), hides it from others (404)', async () => {
    await api().get(`/api/orders/${state.orderId}`).set(auth(state.token)).expect(200)
    await api().get(`/api/orders/${state.orderId}`).set(auth(state.otherToken)).expect(404)
    await api().get('/api/orders/123').set(auth(state.token)).expect(400)
  })

  it('admins can view any order and list all orders', async () => {
    await api().get(`/api/orders/${state.orderId}`).set(auth(state.adminToken)).expect(200)
    const all = await api().get('/api/orders?all=true').set(auth(state.adminToken)).expect(200)
    assert.equal(all.body.meta.total, 1)
  })
})

/* ═══════════════ Reviews ═══════════════ */

describe('Reviews', () => {
  it('lists reviews with a rating summary', async () => {
    const res = await api().get(`/api/products/${state.products.tee.slug}/reviews`).expect(200)
    assert.deepEqual(res.body.data, [])
    assert.equal(res.body.meta.summary.count, 0)
  })

  it('requires authentication to post (401) and validates input (400)', async () => {
    await api().post(`/api/products/${state.products.tee.slug}/reviews`).send({ rating: 5 }).expect(401)
    await api().post(`/api/products/${state.products.tee.slug}/reviews`).set(auth(state.token)).send({ rating: 9, title: 'x', comment: 'short' }).expect(400)
  })

  it('creates a verified review after purchase and updates the product rating', async () => {
    const res = await api()
      .post(`/api/products/${state.products.tee.slug}/reviews`)
      .set(auth(state.token))
      .send({ rating: 4, title: 'Lovely tee', comment: 'Soft, well cut and true to size. Would buy again.', size: 'M', fit: 'True to size' })
      .expect(201)
    assert.equal(res.body.data.verifiedPurchase, true)
    assert.equal(res.body.data.name, 'Ada Lovelace')
    state.reviewId = res.body.data.id

    const product = await api().get(`/api/products/${state.products.tee.slug}`).expect(200)
    assert.equal(product.body.data.rating, 4)
    assert.equal(product.body.data.numReviews, 1)
  })

  it('allows one review per customer per product (409)', async () => {
    await api()
      .post(`/api/products/${state.products.tee.slug}/reviews`)
      .set(auth(state.token))
      .send({ rating: 5, title: 'Again', comment: 'Trying to review the same product twice here.' })
      .expect(409)
  })

  it('a second customer’s review is unverified and changes the average', async () => {
    const res = await api()
      .post(`/api/products/${state.products.tee.slug}/reviews`)
      .set(auth(state.otherToken))
      .send({ rating: 2, title: 'Not for me', comment: 'The fabric was thinner than I expected it to be.' })
      .expect(201)
    assert.equal(res.body.data.verifiedPurchase, false)
    const list = await api().get(`/api/products/${state.products.tee.slug}/reviews?sort=highest`).expect(200)
    assert.equal(list.body.meta.summary.average, 3)
    assert.deepEqual(list.body.data.map((r) => r.rating), [4, 2])
    assert.equal(list.body.meta.summary.breakdown[4], 1)
  })

  it('filters reviews by star rating', async () => {
    const res = await api().get(`/api/products/${state.products.tee.slug}/reviews?rating=2`).expect(200)
    assert.equal(res.body.data.length, 1)
    assert.equal(res.body.meta.total, 1)
  })

  it('only the author or an admin can delete a review', async () => {
    await api().delete(`/api/reviews/${state.reviewId}`).set(auth(state.otherToken)).expect(403)
    await api().delete(`/api/reviews/${state.reviewId}`).set(auth(state.token)).expect(200)
    await api().delete(`/api/reviews/${state.reviewId}`).set(auth(state.token)).expect(404)
    const product = await api().get(`/api/products/${state.products.tee.slug}`).expect(200)
    assert.equal(product.body.data.numReviews, 1)
    assert.equal(product.body.data.rating, 2)
  })
})
