import crypto from 'node:crypto'
import bcrypt from 'bcrypt'
import { User, identifierFilter } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'
import { sendSuccess, signToken } from '../utils/helpers.js'
import { config } from '../config/env.js'

// Compared against when the account is unknown, so response time doesn't reveal which accounts exist
const DUMMY_HASH = bcrypt.hashSync('timing-safe-placeholder', 12)

const authPayload = (user, remember = false) => ({
  user: user.toJSON(),
  token: signToken(user._id, remember),
  expiresIn: remember ? config.jwtRememberExpiresIn : config.jwtExpiresIn,
})

/** Looks up an account by email or username and checks the password in constant-ish time. */
const verifyCredentials = async (identifier, password) => {
  const user = await User.findOne(identifierFilter(identifier)).select('+password')
  const valid = user ? await user.comparePassword(password) : await bcrypt.compare(password, DUMMY_HASH)
  return valid ? user : null
}

/** POST /api/auth/register — { name, email, username, password } */
export const register = async (req, res) => {
  const { name, email, username, password } = req.body

  if (await User.exists({ email })) throw ApiError.conflict('An account with this email already exists')
  if (await User.exists({ username })) {
    throw new ApiError(409, 'This username is already taken', [{ field: 'username', message: 'This username is already taken' }])
  }

  // Fields are picked explicitly — clients can never set `role`
  const user = await User.create({ name, email, username, password, role: 'user' })
  sendSuccess(res, authPayload(user), { status: 201 })
}

/** POST /api/auth/login — shoppers. { identifier (email or username), password, remember? } */
export const login = async (req, res) => {
  const { identifier, password, remember = false } = req.body
  const user = await verifyCredentials(identifier, password)
  if (!user) throw ApiError.unauthorized('Invalid email/username or password')
  if (user.role === 'admin') {
    throw ApiError.forbidden('Administrator accounts sign in through the Admin Portal')
  }
  sendSuccess(res, authPayload(user, remember))
}

/**
 * POST /api/auth/admin/login — administrators only.
 * Non-admin accounts get the same 401 as wrong credentials, so the portal
 * never confirms which shopper accounts exist.
 */
export const adminLogin = async (req, res) => {
  const { identifier, password, remember = false } = req.body
  const user = await verifyCredentials(identifier, password)
  if (!user || user.role !== 'admin') throw ApiError.unauthorized('Invalid administrator credentials')
  sendSuccess(res, authPayload(user, remember))
}

/** GET /api/auth/me */
export const me = async (req, res) => {
  sendSuccess(res, { user: req.user.toJSON() })
}

/** PUT /api/auth/profile — name, email, username, phone and default address. */
export const updateProfile = async (req, res) => {
  const { name, email, username, phone, address } = req.body
  const user = req.user

  if (email !== undefined && email !== user.email) {
    if (await User.exists({ email, _id: { $ne: user._id } })) throw ApiError.conflict('An account with this email already exists')
    user.email = email
  }
  if (username !== undefined && username !== user.username) {
    if (await User.exists({ username, _id: { $ne: user._id } })) throw ApiError.conflict('This username is already taken')
    user.username = username
  }
  if (name !== undefined) user.name = name
  if (phone !== undefined) user.phone = phone
  if (address !== undefined) user.address = address === null ? undefined : address

  await user.save()
  sendSuccess(res, { user: user.toJSON() })
}

/**
 * PUT /api/auth/change-password — requires the current password.
 * All previously issued tokens stop working; a fresh token is returned.
 */
export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body
  const user = await User.findById(req.user._id).select('+password')

  if (!(await user.comparePassword(currentPassword))) {
    throw ApiError.badRequest('Validation failed', [{ field: 'currentPassword', message: 'Your current password is incorrect' }])
  }
  if (await user.comparePassword(newPassword)) {
    throw ApiError.badRequest('Validation failed', [{ field: 'newPassword', message: 'Choose a password you haven’t used for this account' }])
  }

  user.password = newPassword
  await user.save()
  sendSuccess(res, { ...authPayload(user), message: 'Password updated' })
}

const GENERIC_RESET_MESSAGE = 'If an account exists for that email, we’ve sent a link to reset the password.'

/**
 * POST /api/auth/forgot-password — { email }
 * Always answers the same way (no account enumeration). The one-time link is
 * valid for 30 minutes. Email delivery isn't configured yet, so outside
 * production the link is printed to the server console.
 */
export const forgotPassword = async (req, res) => {
  const user = await User.findOne({ email: req.body.email })
  if (user) {
    const token = user.createPasswordResetToken(30)
    await user.save({ validateBeforeSave: false })
    const link = `${config.clientUrls[0]}/reset-password/${token}`
    if (config.isTest) res.set('X-Test-Reset-Token', token)
    else if (!config.isProduction) console.log(`\n🔑 Password reset link for ${user.email} (valid 30 min):\n   ${link}\n`)
    // Deployment: send `link` by email here (SMTP / email provider)
  }
  sendSuccess(res, { message: GENERIC_RESET_MESSAGE })
}

/** POST /api/auth/reset-password — { token, password } */
export const resetPassword = async (req, res) => {
  const hash = crypto.createHash('sha256').update(req.body.token).digest('hex')
  const user = await User.findOne({ resetPasswordTokenHash: hash, resetPasswordExpiresAt: { $gt: new Date() } }).select(
    '+resetPasswordTokenHash +resetPasswordExpiresAt',
  )
  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired — please request a new one')

  user.password = req.body.password // hashed by the pre-save hook; also revokes old sessions
  user.resetPasswordTokenHash = undefined
  user.resetPasswordExpiresAt = undefined
  await user.save()
  sendSuccess(res, { message: 'Your password has been reset — please sign in' })
}
