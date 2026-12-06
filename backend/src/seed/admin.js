/**
 * Admin account seeding — credentials come ONLY from the backend .env:
 *
 *   ADMIN_NAME=AVENZA Administrator
 *   ADMIN_USERNAME=…
 *   ADMIN_EMAIL=…
 *   ADMIN_PASSWORD=…
 *
 *   npm run seed:admin
 *
 * - Creates the admin only if it does not already exist (never overwrites a password).
 * - The password is hashed with bcrypt by the User model before it is stored.
 * - Refuses to silently promote an existing shopper account to admin.
 * - With missing settings it explains what to add instead of using defaults.
 */
import { pathToFileURL } from 'node:url'
import { User } from '../models/User.js'

const USERNAME = /^[a-z0-9._]{3,30}$/

const instructions = (problems) => `
✗ Admin account not created:
${problems.map((p) => `   • ${p}`).join('\n')}

  Add these to backend/.env (never commit real values):

    ADMIN_NAME=AVENZA Administrator
    ADMIN_USERNAME=your_admin_username      # 3–30 chars: a-z 0-9 . _
    ADMIN_EMAIL=you@yourdomain.com
    ADMIN_PASSWORD=a-long-unique-passphrase # ≥ 12 chars with letters and numbers

  Then run:  npm run seed:admin
`

/** Existing shopper accounts moved to the USER role name. Idempotent. */
export const migrateRoles = async () => {
  const { modifiedCount } = await User.updateMany({ role: 'customer' }, { $set: { role: 'user' } })
  return modifiedCount
}

export async function ensureAdmin(env = process.env) {
  const name = (env.ADMIN_NAME || 'AVENZA Administrator').trim()
  const username = (env.ADMIN_USERNAME ?? '').trim().toLowerCase()
  const email = (env.ADMIN_EMAIL ?? '').trim().toLowerCase()
  const password = env.ADMIN_PASSWORD ?? ''

  const problems = []
  if (!username) problems.push('ADMIN_USERNAME is not set')
  else if (!USERNAME.test(username)) problems.push('ADMIN_USERNAME must be 3–30 characters: a-z, 0-9, dots or underscores')
  if (!email) problems.push('ADMIN_EMAIL is not set')
  else if (!/^\S+@\S+\.\S+$/.test(email)) problems.push('ADMIN_EMAIL is not a valid email address')
  if (!password) problems.push('ADMIN_PASSWORD is not set')
  else if (password.length < 12 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    problems.push('ADMIN_PASSWORD must be at least 12 characters and include letters and numbers')
  } else if (/^(change-me|password|admin)/i.test(password)) {
    problems.push('ADMIN_PASSWORD still looks like a placeholder — choose a real secret')
  }
  if (problems.length) {
    console.log(instructions(problems))
    return { created: false, reason: 'config' }
  }

  const existing = await User.findOne({ $or: [{ email }, { username }] })
  if (existing) {
    if (existing.role !== 'admin') {
      console.log(`✗ ${existing.email} already exists as a shopper account — it was NOT promoted to admin.\n  Use a different ADMIN_EMAIL / ADMIN_USERNAME.`)
      return { created: false, reason: 'conflict' }
    }
    // Fill in a missing username for admins created before usernames existed; never touch the password
    if (!existing.username && !(await User.exists({ username, _id: { $ne: existing._id } }))) {
      existing.username = username
      await existing.save()
      console.log(`✓ Admin ${existing.email} already exists — username set to "${username}" (password unchanged)`)
    } else {
      console.log(`✓ Admin ${existing.email} already exists — nothing changed (password unchanged)`)
    }
    return { created: false, reason: 'exists' }
  }

  await User.create({ name, username, email, password, role: 'admin' })
  console.log(`✓ Admin account created: ${username} <${email}> (password stored as a bcrypt hash)`)
  return { created: true }
}

// CLI: node src/seed/admin.js
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { connectDB, disconnectDB } = await import('../config/db.js')
  try {
    await connectDB()
    const migrated = await migrateRoles()
    if (migrated) console.log(`✓ ${migrated} account(s) moved to the "user" role`)
    const result = await ensureAdmin()
    if (result.reason === 'config' || result.reason === 'conflict') process.exitCode = 1
  } catch (err) {
    console.error('✗ Admin seeding failed:', err.message)
    process.exitCode = 1
  } finally {
    await disconnectDB()
  }
}
