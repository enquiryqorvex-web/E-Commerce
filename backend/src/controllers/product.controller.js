import fs from 'node:fs/promises'
import path from 'node:path'
import mongoose from 'mongoose'
import { matchedData } from 'express-validator'
import { Product } from '../models/Product.js'
import { Category } from '../models/Category.js'
import { Review } from '../models/Review.js'
import { Cart } from '../models/Cart.js'
import { Wishlist } from '../models/Wishlist.js'
import { ApiError } from '../utils/ApiError.js'
import { escapeRegex, sendSuccess, slugify, toList } from '../utils/helpers.js'
import { UPLOAD_ROOT } from '../middleware/upload.js'

/** Deletes files we host in /uploads/products that no remaining product references. */
const removeOrphanedUploads = async (urls) => {
  for (const url of urls) {
    let pathname
    try {
      pathname = new URL(url).pathname
    } catch {
      continue
    }
    // Only files we host ourselves: /uploads/products/<uuid>.<ext>
    const match = pathname.match(/^\/uploads\/products\/([0-9a-f-]{36}\.(?:jpg|png|webp|avif))$/)
    if (!match) continue // external images (e.g. Unsplash) are never touched
    const stillUsed = await Product.exists({ 'images.url': { $regex: `/uploads/products/${match[1].replace('.', '\\.')}$` } })
    if (stillUsed) continue
    await fs.rm(path.join(UPLOAD_ROOT, 'products', match[1]), { force: true })
  }
}

const SORTS = {
  featured: { isFeatured: -1, isBestseller: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
  'price-asc': { finalPrice: 1, _id: 1 },
  'price-desc': { finalPrice: -1, _id: 1 },
  rating: { rating: -1, numReviews: -1, _id: 1 },
}

const EDITABLE_FIELDS = [
  'name', 'description', 'details', 'price', 'discountPrice', 'subcategory', 'images',
  'sizes', 'colors', 'stock', 'isFeatured', 'isNewArrival', 'isTrending', 'isBestseller', 'badge', 'sku',
]

/** Finds a product by Mongo id or slug. */
export const findProduct = async (idOrSlug, { populate = true } = {}) => {
  const filter = mongoose.isValidObjectId(idOrSlug) && /^[a-f0-9]{24}$/i.test(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() }
  const query = Product.findOne(filter)
  if (populate) query.populate('category', 'name slug')
  const product = await query
  if (!product) throw ApiError.notFound('Product not found')
  return product
}

/** Resolves a category given its id or slug. */
const resolveCategory = async (value) => {
  const filter = mongoose.isValidObjectId(value) && /^[a-f0-9]{24}$/i.test(value)
    ? { _id: value }
    : { slug: slugify(value) }
  const category = await Category.findOne(filter)
  if (!category) throw ApiError.badRequest('Validation failed', [{ field: 'category', message: 'Category not found' }])
  return category
}

/** Builds a MongoDB filter from validated query params. */
const buildFilter = async (q) => {
  const and = []

  if (q.q) {
    // Every word must match the name, type or colour (same rules as the storefront search)
    q.q.split(/\s+/).filter(Boolean).slice(0, 8).forEach((word) => {
      const stem = word.length > 3 ? word.replace(/(es|s)$/i, '') : word
      const rx = new RegExp(escapeRegex(stem), 'i')
      and.push({ $or: [{ name: rx }, { subcategory: rx }, { 'colors.name': rx }] })
    })
  }

  if (q.category) {
    const slugs = toList(q.category).map(slugify)
    const ids = await Category.find({ slug: { $in: slugs } }).distinct('_id')
    and.push({ category: { $in: ids } })
  }
  if (q.type) and.push({ subcategory: { $in: toList(q.type).map((t) => t.toLowerCase()) } })
  if (q.color) {
    and.push({ 'colors.name': { $in: toList(q.color).map((c) => new RegExp(`^${escapeRegex(c)}$`, 'i')) } })
  }
  if (q.size) and.push({ stock: { $elemMatch: { size: { $in: toList(q.size) }, quantity: { $gt: 0 } } } })
  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    and.push({
      finalPrice: {
        ...(q.minPrice !== undefined ? { $gte: q.minPrice } : {}),
        ...(q.maxPrice !== undefined ? { $lte: q.maxPrice } : {}),
      },
    })
  }
  if (q.featured !== undefined) and.push({ isFeatured: q.featured })
  if (q.isNew !== undefined) and.push({ isNewArrival: q.isNew })
  if (q.trending !== undefined) and.push({ isTrending: q.trending })
  if (q.bestseller !== undefined) and.push({ isBestseller: q.bestseller })
  if (q.onSale !== undefined) and.push({ discountPrice: q.onSale ? { $ne: null } : null })
  if (q.inStock) and.push({ 'stock.quantity': { $gt: 0 } })

  return and.length ? { $and: and } : {}
}

/** GET /api/products — search, filter, sort and paginate. */
export const listProducts = async (req, res) => {
  const q = matchedData(req, { locations: ['query'] })
  const page = q.page ?? 1
  const limit = q.limit ?? 24
  const filter = await buildFilter(q)

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(SORTS[q.sort ?? 'featured'])
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ])

  sendSuccess(res, items, {
    meta: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  })
}

/** GET /api/products/:id — by id or slug. */
export const getProduct = async (req, res) => {
  sendSuccess(res, await findProduct(req.params.id))
}

/** Picks editable fields from the request body. */
const pickFields = (body) =>
  Object.fromEntries(EDITABLE_FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]))

/** Ensures a unique slug by appending -2, -3… if needed. */
const uniqueSlug = async (name, excludeId) => {
  const base = slugify(name) || 'product'
  let slug = base
  for (let i = 2; await Product.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }); i++) {
    slug = `${base}-${i}`
  }
  return slug
}

/** POST /api/products (admin) */
export const createProduct = async (req, res) => {
  const category = await resolveCategory(req.body.category)
  const product = new Product({
    ...pickFields(req.body),
    category: category._id,
    slug: await uniqueSlug(req.body.name),
  })
  await product.save()
  await product.populate('category', 'name slug')
  sendSuccess(res, product, { status: 201 })
}

/** PUT /api/products/:id (admin) — partial update; the slug stays stable. */
export const updateProduct = async (req, res) => {
  const product = await findProduct(req.params.id, { populate: false })
  Object.assign(product, pickFields(req.body))
  if (req.body.category !== undefined) product.category = (await resolveCategory(req.body.category))._id
  await product.save()
  await product.populate('category', 'name slug')
  sendSuccess(res, product)
}

/** DELETE /api/products/:id (admin) — also cleans up carts, wishlists and reviews. */
export const deleteProduct = async (req, res) => {
  const product = await findProduct(req.params.id, { populate: false })
  await Promise.all([
    product.deleteOne(),
    Review.deleteMany({ product: product._id }),
    Wishlist.updateMany({}, { $pull: { products: product._id } }),
    Cart.updateMany({}, { $pull: { items: { product: product._id } } }),
  ])
  await removeOrphanedUploads(product.images.map((i) => i.url))
  sendSuccess(res, { id: product._id, message: 'Product deleted' })
}
