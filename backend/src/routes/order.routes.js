import { Router } from 'express'
import { adminOnly, protect } from '../middleware/auth.js'
import { cancelOrderRules, createOrderRules, listOrdersRules, orderIdRules, updateOrderStatusRules } from '../validators/index.js'
import { cancelOrder, createOrder, getOrder, listOrders, updateOrderStatus } from '../controllers/order.controller.js'

const router = Router()

router.use(protect)

router.get('/', listOrdersRules, listOrders)
router.post('/', createOrderRules, createOrder)
router.get('/:id', orderIdRules, getOrder)
router.post('/:id/cancel', cancelOrderRules, cancelOrder)
router.patch('/:id/status', adminOnly, updateOrderStatusRules, updateOrderStatus)

export default router
