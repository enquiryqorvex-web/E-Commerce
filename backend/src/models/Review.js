import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    // Imported / seeded reviews have no linked account
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    location: { type: String, trim: true, maxlength: 60, default: '' },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    comment: { type: String, required: true, trim: true, maxlength: 2000 },
    size: { type: String, trim: true, default: '' },
    fit: { type: String, enum: ['', 'Runs small', 'True to size', 'Runs large'], default: '' },
    verifiedPurchase: { type: Boolean, default: false },
    helpful: { type: Number, min: 0, default: 0 },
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

// One review per user per product (seeded reviews without a user are exempt)
reviewSchema.index(
  { product: 1, user: 1 },
  { unique: true, partialFilterExpression: { user: { $type: 'objectId' } } },
)

/** Recalculates a product's average rating and review count. */
reviewSchema.statics.syncProductRating = async function syncProductRating(productId) {
  const [stats] = await this.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)) } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ])
  await mongoose.model('Product').updateOne(
    { _id: productId },
    { rating: stats ? Math.round(stats.avg * 10) / 10 : 0, numReviews: stats?.count ?? 0 },
  )
}

export const Review = mongoose.model('Review', reviewSchema)
