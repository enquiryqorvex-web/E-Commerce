import { Router } from 'express'
import { adminOnly, protect } from '../middleware/auth.js'
import { adminIdRules, createCategoryRules, updateCategoryRules } from '../validators/index.js'
import { createCategory, deleteCategory, listCategories, updateCategory } from '../controllers/category.controller.js'

const router = Router()

router.get('/', listCategories)
router.post('/', protect, adminOnly, createCategoryRules, createCategory)
router.put('/:id', protect, adminOnly, updateCategoryRules, updateCategory)
router.delete('/:id', protect, adminOnly, adminIdRules, deleteCategory)

export default router
