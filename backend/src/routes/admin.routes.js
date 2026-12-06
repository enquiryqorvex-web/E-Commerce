import { Router } from 'express'
import { adminOnly, protect } from '../middleware/auth.js'
import { handleUpload } from '../middleware/upload.js'
import * as v from '../validators/index.js'
import * as admin from '../controllers/admin.controller.js'

const router = Router()

// Every admin endpoint: a valid token AND the admin role (401 / 403 otherwise)
router.use(protect, adminOnly)

router.get('/stats', v.adminStatsRules, admin.getStats)

router.get('/products', v.adminProductsRules, admin.listProducts)
router.patch('/products/:id/stock', v.updateStockRules, admin.updateStock)
router.post('/uploads', handleUpload, admin.uploadImages)

router.get('/categories', admin.listCategories)

router.get('/orders', v.adminOrdersRules, admin.listOrders)
router.get('/orders/:id', v.adminIdRules, admin.getOrder)

router.get('/customers', v.adminCustomersRules, admin.listCustomers)
router.get('/customers/:id', v.adminIdRules, admin.getCustomer)

export default router
