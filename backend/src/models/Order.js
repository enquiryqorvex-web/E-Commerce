import mongoose from 'mongoose'

/** Snapshot of the product at purchase time — orders never change if the product does. */
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    image: { type: String, required: true },
    size: { type: String, required: true },
    color: { type: String, required: true },
    /** Regular price at purchase time. */
    listPrice: { type: Number, min: 0 },
    /** Price actually charged per unit (after any sale price). */
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
)

export const addressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true, default: '' },
    city: { type: String, required: true, trim: true },
    state: { type: String, trim: true, default: '' },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
  },
  { _id: false },
)

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']
export const PAYMENT_STATUSES = ['unpaid', 'paid', 'failed', 'refunded']
export const PAYMENT_METHODS = ['cod', 'razorpay']

const statusEventSchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    note: { type: String, trim: true, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
)

/** Provider references only — card data never touches our servers. */
const paymentSchema = new mongoose.Schema(
  {
    provider: { type: String, enum: ['', 'razorpay'], default: '' },
    providerOrderId: { type: String, default: '', index: true },
    providerPaymentId: { type: String, default: '' },
    amount: { type: Number, min: 0 }, // smallest currency unit, as sent to the provider
    currency: { type: String, default: '' },
    paidAt: { type: Date },
    failureReason: { type: String, default: '' },
  },
  { _id: false },
)

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    items: {
      type: [orderItemSchema],
      validate: { validator: (v) => v.length > 0, message: 'An order needs at least one item' },
    },
    shippingAddress: { type: addressSchema, required: true },

    // ─── Money (always computed on the server) ───
    subtotal: { type: Number, min: 0 }, // at regular prices
    saleDiscount: { type: Number, min: 0, default: 0 },
    couponCode: { type: String, default: '' },
    couponDiscount: { type: Number, min: 0, default: 0 },
    itemsPrice: { type: Number, required: true, min: 0 }, // after sale prices, before coupon
    shippingMethod: { type: String, enum: ['standard', 'express'], default: 'standard' },
    shippingPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },

    // ─── Status ───
    status: { type: String, enum: ORDER_STATUSES, default: 'pending', index: true },
    statusHistory: { type: [statusEventSchema], default: [] },
    cancelledAt: { type: Date },
    cancelReason: { type: String, trim: true, default: '' },

    // ─── Payment ───
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'cod' },
    // Only ever set to "paid" after server-side verification (or cash collected on delivery)
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'unpaid' },
    payment: { type: paymentSchema, default: () => ({}) },
    /** Unpaid online orders release their stock after this time. */
    expiresAt: { type: Date, index: true },

    notes: { type: String, trim: true, maxlength: 500, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id
        delete ret._id
        return ret
      },
    },
  },
)

/** Appends to the status timeline and updates the current status. */
orderSchema.methods.setStatus = function setStatus(status, note = '') {
  this.status = status
  this.statusHistory.push({ status, note, at: new Date() })
}

export const Order = mongoose.model('Order', orderSchema)
