import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import * as v from '../validators/index.js'
import * as cart from '../controllers/cart.controller.js'

const router = Router()

router.use(protect) // every cart route requires a signed-in user

router.get('/', v.cartQueryRules, cart.getCart)
router.post('/', v.addToCartRules, cart.addToCart)
router.post('/merge', v.mergeCartRules, cart.mergeCart)
router.post('/buy-now', v.buyNowRules, cart.buyNowQuote)
router.delete('/', cart.clearCart)
router.post('/coupon', v.applyCouponRules, cart.applyCoupon)
router.delete('/coupon', cart.removeCoupon)
router.put('/:itemId', v.updateCartItemRules, cart.updateCartItem)
router.delete('/:itemId', v.cartItemIdRules, cart.removeCartItem)

export default router
