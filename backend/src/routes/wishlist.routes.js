import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import { addToWishlistRules, moveToCartRules, wishlistProductIdRules } from '../validators/index.js'
import { addToWishlist, getWishlist, moveToCart, removeFromWishlist } from '../controllers/wishlist.controller.js'

const router = Router()

router.use(protect)

router.get('/', getWishlist)
router.post('/', addToWishlistRules, addToWishlist)
router.delete('/:productId', wishlistProductIdRules, removeFromWishlist)
router.post('/:productId/move-to-cart', moveToCartRules, moveToCart)

export default router
