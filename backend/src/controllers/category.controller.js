import { Category } from '../models/Category.js'
import { Product } from '../models/Product.js'
import { ApiError } from '../utils/ApiError.js'
import { sendSuccess, slugify } from '../utils/helpers.js'

/** GET /api/categories — active categories with product counts. */
export const listCategories = async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }),
    Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ])
  const byId = new Map(counts.map((c) => [String(c._id), c.count]))
  sendSuccess(
    res,
    categories.map((c) => ({ ...c.toJSON(), productCount: byId.get(String(c._id)) ?? 0 })),
  )
}

/** POST /api/categories (admin) */
export const createCategory = async (req, res) => {
  const { name, description, image, sortOrder } = req.body
  const slug = slugify(name)
  if (await Category.exists({ $or: [{ slug }, { name }] })) {
    throw ApiError.conflict('A category with this name already exists')
  }
  const category = await Category.create({ name, slug, description, image, sortOrder })
  sendSuccess(res, category, { status: 201 })
}

/** PUT /api/categories/:id (admin) — partial update; the slug follows the name. */
export const updateCategory = async (req, res) => {
  const category = await Category.findById(req.params.id)
  if (!category) throw ApiError.notFound('Category not found')

  const { name, description, image, sortOrder, isActive } = req.body
  if (name !== undefined && name !== category.name) {
    const slug = slugify(name)
    if (await Category.exists({ _id: { $ne: category._id }, $or: [{ slug }, { name }] })) {
      throw ApiError.conflict('A category with this name already exists')
    }
    category.name = name
    category.slug = slug
  }
  if (description !== undefined) category.description = description
  if (image !== undefined) category.image = image
  if (sortOrder !== undefined) category.sortOrder = sortOrder
  if (isActive !== undefined) category.isActive = isActive
  await category.save()
  sendSuccess(res, category)
}

/** DELETE /api/categories/:id (admin) — refused while products still use it. */
export const deleteCategory = async (req, res) => {
  const category = await Category.findById(req.params.id)
  if (!category) throw ApiError.notFound('Category not found')
  const inUse = await Product.countDocuments({ category: category._id })
  if (inUse) {
    throw ApiError.conflict(`${category.name} still has ${inUse} product${inUse === 1 ? '' : 's'} — move or delete them first`)
  }
  await category.deleteOne()
  sendSuccess(res, { id: category._id, message: 'Category deleted' })
}
