import crypto from 'node:crypto'
import mongoose from 'mongoose'
import bcrypt from 'bcrypt'
import { addressSchema } from './Order.js'

const SALT_ROUNDS = 12

/** The two roles. Roles are never accepted from clients — admins are created by the seed script. */
export const ROLES = ['user', 'admin']

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    /** Optional for accounts created before usernames existed (sparse unique index). */
    username: {
      type: String,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      match: /^[a-z0-9._]+$/,
      unique: true,
      sparse: true,
    },
    // Never returned by queries unless explicitly requested with .select('+password')
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ROLES, default: 'user' },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    /** Default shipping address, used to pre-fill checkout. */
    address: { type: addressSchema, default: undefined },
    /** Tokens issued before this moment are rejected (set when the password changes). */
    passwordChangedAt: { type: Date, select: false },
    /** SHA-256 of the one-time reset token (the raw token is only ever sent to the user). */
    resetPasswordTokenHash: { type: String, select: false },
    resetPasswordExpiresAt: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id
        delete ret._id
        delete ret.password
        delete ret.passwordChangedAt
        delete ret.resetPasswordTokenHash
        delete ret.resetPasswordExpiresAt
        return ret
      },
    },
  },
)

// Hash the password whenever it is set or changed
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS)
  // Invalidate existing sessions when an existing user changes their password.
  // (1s back-dated so the token issued right after the change stays valid.)
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000)
})

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password)
}

/** Creates a one-time reset token valid for `minutes`. Returns the raw token. */
userSchema.methods.createPasswordResetToken = function createPasswordResetToken(minutes = 30) {
  const token = crypto.randomBytes(32).toString('hex')
  this.resetPasswordTokenHash = crypto.createHash('sha256').update(token).digest('hex')
  this.resetPasswordExpiresAt = new Date(Date.now() + minutes * 60 * 1000)
  return token
}

/** Email or username → normalised Mongo filter. */
export const identifierFilter = (identifier) => {
  const value = String(identifier ?? '').trim().toLowerCase()
  return value.includes('@') ? { email: value } : { username: value }
}

export const User = mongoose.model('User', userSchema)
