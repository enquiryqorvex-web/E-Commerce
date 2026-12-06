import mongoose from 'mongoose'

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 30 },
    description: { type: String, trim: true, default: '' },
    type: { type: String, enum: ['percent', 'fixed'], required: true },
    /** Percentage (1–100) or a fixed amount in store currency. */
    value: { type: Number, required: true, min: 0 },
    /** Minimum merchandise total (after sale prices) required. */
    minSubtotal: { type: Number, min: 0, default: 0 },
    /** Cap for percentage discounts (0 = no cap). */
    maxDiscount: { type: Number, min: 0, default: 0 },
    startsAt: { type: Date },
    expiresAt: { type: Date },
    /** Total redemptions allowed (0 = unlimited). */
    usageLimit: { type: Number, min: 0, default: 0 },
    usedCount: { type: Number, min: 0, default: 0 },
    /** Redemptions per customer (0 = unlimited). */
    perUserLimit: { type: Number, min: 0, default: 1 },
    firstOrderOnly: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
)

export const Coupon = mongoose.model('Coupon', couponSchema)
