import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import { createPaymentOrderRules, verifyPaymentRules } from '../validators/index.js'
import { createPaymentOrder, getPaymentConfig, verifyPayment } from '../controllers/payment.controller.js'

const router = Router()

// The webhook (POST /razorpay/webhook) is mounted in app.js with a raw body parser.
router.get('/config', getPaymentConfig)
router.post('/razorpay/order', protect, createPaymentOrderRules, createPaymentOrder)
router.post('/razorpay/verify', protect, verifyPaymentRules, verifyPayment)

export default router
