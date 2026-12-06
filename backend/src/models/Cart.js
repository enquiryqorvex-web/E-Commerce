import mongoose from 'mongoose'

const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1, max: 10 },
  },
  { timestamps: true },
)

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: { type: [cartItemSchema], default: [] },
    /** Discount code applied by the customer (re-validated on every read and at checkout). */
    couponCode: { type: String, uppercase: true, trim: true, default: '' },
  },
  { timestamps: true },
)

export const Cart = mongoose.model('Cart', cartSchema)
