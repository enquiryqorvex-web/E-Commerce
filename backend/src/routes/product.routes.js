import { Router } from 'express'
import { adminOnly, optionalAuth, protect } from '../middleware/auth.js'
import * as v from '../validators/index.js'
import * as products from '../controllers/product.controller.js'
import { createReview, listReviews } from '../controllers/review.controller.js'

const router = Router()

router.get('/', v.listProductsRules, products.listProducts)
router.get('/:id', v.productIdRules, products.getProduct)
router.post('/', protect, adminOnly, v.createProductRules, products.createProduct)
router.put('/:id', protect, adminOnly, v.updateProductRules, products.updateProduct)
router.delete('/:id', protect, adminOnly, v.productIdRules, products.deleteProduct)

// Reviews are nested under their product
router.get('/:id/reviews', optionalAuth, v.listReviewsRules, listReviews)
router.post('/:id/reviews', protect, v.createReviewRules, createReview)

export default router
