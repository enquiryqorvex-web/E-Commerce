import { matchedData } from 'express-validator'
import { Review } from '../models/Review.js'
import { Order } from '../models/Order.js'
import { ApiError } from '../utils/ApiError.js'
import { sendSuccess } from '../utils/helpers.js'
import { findProduct } from './product.controller.js'

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  highest: { rating: -1, createdAt: -1 },
  lowest: { rating: 1, createdAt: -1 },
  helpful: { helpful: -1, createdAt: -1 },
}

/** GET /api/products/:id/reviews — paginated reviews plus a rating summary. */
export const listReviews = async (req, res) => {
  const q = matchedData(req, { locations: ['query'] })
  const product = await findProduct(req.params.id, { populate: false })
  const page = q.page ?? 1
  const limit = q.limit ?? 10
  const filter = { product: product._id, ...(q.rating ? { rating: q.rating } : {}) }

  const [reviews, filteredTotal, distribution] = await Promise.all([
    Review.find(filter).sort(SORTS[q.sort ?? 'newest']).skip((page - 1) * limit).limit(limit),
    Review.countDocuments(filter),
    Review.aggregate([{ $match: { product: product._id } }, { $group: { _id: '$rating', count: { $sum: 1 } } }]),
  ])

  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  distribution.forEach((d) => {
    breakdown[d._id] = d.count
  })

  sendSuccess(
    res,
    reviews.map((r) => ({ ...r.toJSON(), isMine: req.user ? String(r.user) === String(req.user._id) : false })),
    {
      meta: {
        page,
        limit,
        total: filteredTotal,
        pages: Math.max(1, Math.ceil(filteredTotal / limit)),
        summary: { average: product.rating, count: product.numReviews, breakdown },
      },
    },
  )
}

/** POST /api/products/:id/reviews — one review per customer per product. */
export const createReview = async (req, res) => {
  const product = await findProduct(req.params.id, { populate: false })

  if (await Review.exists({ product: product._id, user: req.user._id })) {
    throw ApiError.conflict('You have already reviewed this product')
  }

  const verifiedPurchase = Boolean(
    await Order.exists({ user: req.user._id, 'items.product': product._id, status: { $ne: 'cancelled' } }),
  )

  const { rating, title, comment, size = '', fit = '' } = req.body
  const review = await Review.create({
    product: product._id,
    user: req.user._id,
    name: req.user.name,
    rating,
    title,
    comment,
    size,
    fit,
    verifiedPurchase,
  })
  await Review.syncProductRating(product._id)

  sendSuccess(res, { ...review.toJSON(), isMine: true }, { status: 201 })
}

/** DELETE /api/reviews/:id — the author or an admin. */
export const deleteReview = async (req, res) => {
  const review = await Review.findById(req.params.id)
  if (!review) throw ApiError.notFound('Review not found')
  if (req.user.role !== 'admin' && String(review.user) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only delete your own reviews')
  }
  await review.deleteOne()
  await Review.syncProductRating(review.product)
  sendSuccess(res, { id: review._id, message: 'Review deleted' })
}
