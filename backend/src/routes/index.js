import { Router } from 'express'
import { dbState } from '../config/db.js'
import { sendSuccess } from '../utils/helpers.js'
import authRoutes from './auth.routes.js'
import productRoutes from './product.routes.js'
import reviewRoutes from './review.routes.js'
import categoryRoutes from './category.routes.js'
import cartRoutes from './cart.routes.js'
import wishlistRoutes from './wishlist.routes.js'
import orderRoutes from './order.routes.js'
import paymentRoutes from './payment.routes.js'
import adminRoutes from './admin.routes.js'

const router = Router()

router.get('/health', (_req, res) =>
  sendSuccess(res, { status: 'ok', database: dbState(), uptime: Math.round(process.uptime()) }),
)

router.use('/auth', authRoutes)
router.use('/products', productRoutes)
router.use('/reviews', reviewRoutes)
router.use('/categories', categoryRoutes)
router.use('/cart', cartRoutes)
router.use('/wishlist', wishlistRoutes)
router.use('/orders', orderRoutes)
router.use('/payments', paymentRoutes)
router.use('/admin', adminRoutes)

export default router
