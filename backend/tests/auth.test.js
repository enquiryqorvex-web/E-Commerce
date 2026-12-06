/**
 * AVENZA authentication: usernames, remember-me sessions, separate user and
 * admin portals, password reset, admin seeding from env, role migration.
 */
process.env.NODE_ENV = 'test'
process.env.STORE_CURRENCY = 'USD' // amounts below are in dollars

import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'

const { config } = await import('../src/config/env.js')
const { connectDB, disconnectDB } = await import('../src/config/db.js')
const { createApp } = await import('../src/app.js')
const { User } = await import('../src/models/User.js')
const { ensureAdmin, migrateRoles } = await import('../src/seed/admin.js')

const app = createApp()
const api = () => request(app)
const auth = (t) => ({ Authorization: `Bearer ${t}` })
const lifetimeDays = (token) => {
  const { iat, exp } = jwt.decode(token)
  return Math.round((exp - iat) / 86400)
}
const quiet = async (fn) => {
  const log = console.log
  console.log = () => {}
  try {
    return await fn()
  } finally {
    console.log = log
  }
}

before(async () => {
  assert.match(config.mongoUri, /test/i)
  await connectDB()
  await mongoose.connection.dropDatabase()
  await User.init()
  await api().post('/api/auth/register').send({ name: 'Zara Khan', email: 'zara@example.com', username: 'zara.k', password: 'Secret123' }).expect(201)
  await User.create({ name: 'Admin', email: 'admin@test.local', username: 'boss', password: 'Admin12345678', role: 'admin' })
})

after(async () => {
  await mongoose.connection.dropDatabase()
  await disconnectDB()
})

describe('User login', () => {
  it('signs in with a username or an email', async () => {
    await api().post('/api/auth/login').send({ identifier: 'Zara.K', password: 'Secret123' }).expect(200)
    await api().post('/api/auth/login').send({ identifier: 'zara@example.com', password: 'Secret123' }).expect(200)
  })

  it('“Remember me” issues a longer session', async () => {
    const short = (await api().post('/api/auth/login').send({ identifier: 'zara.k', password: 'Secret123' })).body.data
    const long = (await api().post('/api/auth/login').send({ identifier: 'zara.k', password: 'Secret123', remember: true })).body.data
    assert.equal(lifetimeDays(short.token), 1)
    assert.equal(lifetimeDays(long.token), 30)
    assert.equal(long.expiresIn, '30d')
  })

  it('administrators cannot use the shopper login (403)', async () => {
    const res = await api().post('/api/auth/login').send({ identifier: 'boss', password: 'Admin12345678' }).expect(403)
    assert.match(res.body.message, /Admin Portal/)
  })

  it('validates the login form', async () => {
    await api().post('/api/auth/login').send({ identifier: '', password: '' }).expect(400)
  })
})

describe('Admin portal login', () => {
  it('signs administrators in by username or email', async () => {
    const res = await api().post('/api/auth/admin/login').send({ identifier: 'boss', password: 'Admin12345678', remember: true }).expect(200)
    assert.equal(res.body.data.user.role, 'admin')
    assert.ok(!JSON.stringify(res.body).includes('password'))
    await api().post('/api/auth/admin/login').send({ identifier: 'admin@test.local', password: 'Admin12345678' }).expect(200)
  })

  it('shoppers get the same 401 as a wrong password (no account enumeration)', async () => {
    const shopper = await api().post('/api/auth/admin/login').send({ identifier: 'zara.k', password: 'Secret123' }).expect(401)
    const wrong = await api().post('/api/auth/admin/login').send({ identifier: 'boss', password: 'Nope12345678' }).expect(401)
    assert.equal(shopper.body.message, wrong.body.message)
  })

  it('a shopper token is refused by admin APIs (403)', async () => {
    const token = (await api().post('/api/auth/login').send({ identifier: 'zara.k', password: 'Secret123' })).body.data.token
    await api().get('/api/admin/stats').set(auth(token)).expect(403)
  })
})

describe('Roles cannot be escalated', () => {
  it('registration and profile updates reject a role field', async () => {
    await api().post('/api/auth/register').send({ name: 'Eve Hack', email: 'eve@example.com', username: 'eve', password: 'Secret123', role: 'admin' }).expect(400)
    const token = (await api().post('/api/auth/login').send({ identifier: 'zara.k', password: 'Secret123' })).body.data.token
    await api().put('/api/auth/profile').set(auth(token)).send({ role: 'admin' }).expect(400)
    assert.equal((await User.findOne({ username: 'zara.k' })).role, 'user')
  })

  it('usernames are validated and unique on profile updates', async () => {
    const token = (await api().post('/api/auth/login').send({ identifier: 'zara.k', password: 'Secret123' })).body.data.token
    await api().put('/api/auth/profile').set(auth(token)).send({ username: 'no spaces!' }).expect(400)
    await api().put('/api/auth/profile').set(auth(token)).send({ username: 'boss' }).expect(409)
    const ok = await api().put('/api/auth/profile').set(auth(token)).send({ username: 'zara.khan' }).expect(200)
    assert.equal(ok.body.data.user.username, 'zara.khan')
  })
})

describe('Password reset', () => {
  it('answers identically for known and unknown emails', async () => {
    const known = await api().post('/api/auth/forgot-password').send({ email: 'zara@example.com' }).expect(200)
    const unknown = await api().post('/api/auth/forgot-password').send({ email: 'ghost@example.com' }).expect(200)
    assert.equal(known.body.data.message, unknown.body.data.message)
    assert.ok(!unknown.headers['x-test-reset-token'])
  })

  it('resets the password with a valid one-time token and revokes old sessions', async () => {
    const oldToken = (await api().post('/api/auth/login').send({ identifier: 'zara.khan', password: 'Secret123' })).body.data.token
    const res = await api().post('/api/auth/forgot-password').send({ email: 'zara@example.com' }).expect(200)
    const resetToken = res.headers['x-test-reset-token']
    assert.match(resetToken, /^[a-f0-9]{64}$/)

    const stored = await User.findOne({ email: 'zara@example.com' }).select('+resetPasswordTokenHash')
    assert.notEqual(stored.resetPasswordTokenHash, resetToken, 'only a hash is stored')

    await new Promise((r) => setTimeout(r, 1100)) // token iat has 1-second resolution
    await api().post('/api/auth/reset-password').send({ token: resetToken, password: 'weak' }).expect(400)
    await api().post('/api/auth/reset-password').send({ token: resetToken, password: 'BrandNew2026' }).expect(200)
    await api().post('/api/auth/reset-password').send({ token: resetToken, password: 'Another2026' }).expect(400) // single use

    await api().get('/api/auth/me').set(auth(oldToken)).expect(401)
    await api().post('/api/auth/login').send({ identifier: 'zara.khan', password: 'Secret123' }).expect(401)
    await api().post('/api/auth/login').send({ identifier: 'zara.khan', password: 'BrandNew2026' }).expect(200)
  })

  it('rejects malformed and expired tokens', async () => {
    await api().post('/api/auth/reset-password').send({ token: 'abc', password: 'BrandNew2026' }).expect(400)
    const res = await api().post('/api/auth/forgot-password').send({ email: 'zara@example.com' })
    await User.updateOne({ email: 'zara@example.com' }, { $set: { resetPasswordExpiresAt: new Date(Date.now() - 1000) } })
    await api().post('/api/auth/reset-password').send({ token: res.headers['x-test-reset-token'], password: 'BrandNew2027' }).expect(400)
  })
})

describe('Admin seeding from environment variables', () => {
  const env = { ADMIN_NAME: 'AVENZA Administrator', ADMIN_USERNAME: 'avenza_owner', ADMIN_EMAIL: 'owner@avenza.test', ADMIN_PASSWORD: 'Sup3r-Secret-Passphrase' }

  it('explains missing or weak settings instead of creating an account', async () => {
    assert.equal((await quiet(() => ensureAdmin({}))).reason, 'config')
    assert.equal((await quiet(() => ensureAdmin({ ...env, ADMIN_PASSWORD: 'short1' }))).reason, 'config')
    assert.equal((await quiet(() => ensureAdmin({ ...env, ADMIN_PASSWORD: 'change-me-Admin123' }))).reason, 'config')
    assert.equal(await User.exists({ email: env.ADMIN_EMAIL }), null)
  })

  it('creates the admin once, with a bcrypt hash', async () => {
    assert.equal((await quiet(() => ensureAdmin(env))).created, true)
    const admin = await User.findOne({ email: env.ADMIN_EMAIL }).select('+password')
    assert.equal(admin.role, 'admin')
    assert.match(admin.password, /^\$2[aby]\$12\$/)
    assert.notEqual(admin.password, env.ADMIN_PASSWORD)
  })

  it('never overwrites an existing admin password', async () => {
    const before = (await User.findOne({ email: env.ADMIN_EMAIL }).select('+password')).password
    assert.equal((await quiet(() => ensureAdmin({ ...env, ADMIN_PASSWORD: 'Different-Passphrase-99' }))).reason, 'exists')
    assert.equal((await User.findOne({ email: env.ADMIN_EMAIL }).select('+password')).password, before)
  })

  it('refuses to promote an existing shopper account', async () => {
    const res = await quiet(() => ensureAdmin({ ...env, ADMIN_EMAIL: 'zara@example.com', ADMIN_USERNAME: 'someone_new' }))
    assert.equal(res.reason, 'conflict')
    assert.equal((await User.findOne({ email: 'zara@example.com' })).role, 'user')
  })

  it('migrates legacy "customer" roles to "user"', async () => {
    await User.collection.insertOne({ name: 'Old', email: 'old@example.com', password: 'x', role: 'customer' })
    assert.equal(await migrateRoles(), 1)
    assert.equal((await User.findOne({ email: 'old@example.com' })).role, 'user')
    assert.equal(await migrateRoles(), 0)
  })
})
