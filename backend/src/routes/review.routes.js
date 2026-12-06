import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import { reviewIdRules } from '../validators/index.js'
import { deleteReview } from '../controllers/review.controller.js'

const router = Router()

router.delete('/:id', protect, reviewIdRules, deleteReview)

export default router
