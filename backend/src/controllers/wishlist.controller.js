import { Wishlist } from '../models/Wishlist.js'
import { Product } from '../models/Product.js'
import { ApiError } from '../utils/ApiError.js'
import { sendSuccess } from '../utils/helpers.js'
import { addItemToCart, formatCart, loadCart } from './cart.controller.js'

const loadWishlist = async (userId) => {
  const wishlist = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    populate: { path: 'category', select: 'name slug' },
  })
  const products = (wishlist?.products ?? []).filter(Boolean)
  return { products, productIds: products.map((p) => p._id) }
}

/** GET /api/wishlist */
export const getWishlist = async (req, res) => {
  sendSuccess(res, await loadWishlist(req.user._id))
}

/** POST /api/wishlist — { productId } (idempotent). */
export const addToWishlist = async (req, res) => {
  const { productId } = req.body
  if (!(await Product.exists({ _id: productId }))) throw ApiError.notFound('Product not found')

  await Wishlist.updateOne(
    { user: req.user._id },
    { $addToSet: { products: productId } },
    { upsert: true },
  )
  sendSuccess(res, await loadWishlist(req.user._id), { status: 201 })
}

/** DELETE /api/wishlist/:productId */
export const removeFromWishlist = async (req, res) => {
  const result = await Wishlist.updateOne(
    { user: req.user._id, products: req.params.productId },
    { $pull: { products: req.params.productId } },
  )
  if (result.matchedCount === 0) throw ApiError.notFound('Product is not in your wishlist')
  sendSuccess(res, await loadWishlist(req.user._id))
}

/**
 * POST /api/wishlist/:productId/move-to-cart — { size, color, quantity? }
 * Adds the chosen variant to the cart (stock-checked) and removes it from the wishlist.
 */
export const moveToCart = async (req, res) => {
  const { productId } = req.params
  const inWishlist = await Wishlist.exists({ user: req.user._id, products: productId })
  if (!inWishlist) throw ApiError.notFound('Product is not in your wishlist')

  const cart = await loadCart(req.user._id)
  await addItemToCart(cart, { productId, size: req.body.size, color: req.body.color, quantity: req.body.quantity ?? 1 })
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: productId } })

  sendSuccess(res, {
    wishlist: await loadWishlist(req.user._id),
    cart: await formatCart(cart, { userId: req.user._id }),
  })
}
