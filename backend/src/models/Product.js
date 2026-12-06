import mongoose from 'mongoose'
import { slugify } from '../utils/helpers.js'

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    alt: { type: String, trim: true, default: '' },
  },
  { _id: false },
)

const colorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    hex: { type: String, required: true, trim: true, match: /^#[0-9a-fA-F]{6}$/ },
  },
  { _id: false },
)

/** Units available per size. */
const stockSchema = new mongoose.Schema(
  {
    size: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false },
)

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, trim: true, unique: true, sparse: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    details: { type: [String], default: [] },

    /** Regular price. */
    price: { type: Number, required: true, min: 0 },
    /** Optional sale price — must be lower than `price`. */
    discountPrice: {
      type: Number,
      min: 0,
      default: null,
      validate: {
        validator(value) {
          return value == null || value < this.price
        },
        message: 'Discount price must be lower than the regular price',
      },
    },
    /** What the customer pays (discountPrice ?? price). Kept in sync for filtering & sorting. */
    finalPrice: { type: Number, min: 0, index: true },

    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    subcategory: { type: String, trim: true, lowercase: true, default: '' },

    images: {
      type: [imageSchema],
      validate: { validator: (v) => v.length > 0, message: 'At least one image is required' },
    },
    sizes: {
      type: [String],
      validate: { validator: (v) => v.length > 0, message: 'At least one size is required' },
    },
    colors: {
      type: [colorSchema],
      validate: { validator: (v) => v.length > 0, message: 'At least one colour is required' },
    },
    stock: { type: [stockSchema], default: [] },

    rating: { type: Number, min: 0, max: 5, default: 0 },
    numReviews: { type: Number, min: 0, default: 0 },

    isFeatured: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    isTrending: { type: Boolean, default: false },
    isBestseller: { type: Boolean, default: false },
    badge: { type: String, trim: true, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id
        delete ret._id
        return ret
      },
    },
  },
)

productSchema.virtual('totalStock').get(function totalStock() {
  return (this.stock ?? []).reduce((sum, s) => sum + s.quantity, 0)
})

productSchema.virtual('discountPercent').get(function discountPercent() {
  return this.discountPrice != null && this.price > 0
    ? Math.round(((this.price - this.discountPrice) / this.price) * 100)
    : 0
})

productSchema.virtual('inStock').get(function inStock() {
  return (this.stock ?? []).some((s) => s.quantity > 0)
})

/** Units available for one size (0 if unknown). */
productSchema.methods.stockFor = function stockFor(size) {
  return this.stock.find((s) => s.size === size)?.quantity ?? 0
}

productSchema.pre('validate', function syncDerivedFields() {
  if (!this.slug && this.name) this.slug = slugify(this.name)
  this.finalPrice = this.discountPrice ?? this.price

  // Every listed size gets a stock entry; entries for removed sizes are dropped
  const bySize = new Map((this.stock ?? []).map((s) => [s.size, s.quantity]))
  this.stock = (this.sizes ?? []).map((size) => ({ size, quantity: bySize.get(size) ?? 0 }))
})

productSchema.index({ createdAt: -1 })

export const Product = mongoose.model('Product', productSchema)
