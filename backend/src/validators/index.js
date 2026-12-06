import { body, param, query } from 'express-validator'
import { validate } from '../middleware/validate.js'

/* ─────────────── Shared ─────────────── */

const mongoId = (field, location = param) =>
  location(field).isMongoId().withMessage(`${field} must be a valid id`)

/** Product routes accept a Mongo id or a URL slug. */
const idOrSlug = param('id')
  .trim()
  .matches(/^([a-f0-9]{24}|[a-z0-9]+(?:-[a-z0-9]+)*)$/i)
  .withMessage('id must be a product id or slug')

const SORTS = ['featured', 'newest', 'price-asc', 'price-desc', 'rating']

/* ─────────────── Auth ─────────────── */

const USERNAME = /^[a-z0-9._]{3,30}$/

const passwordRule = (field) =>
  body(field)
    .isString()
    .withMessage('Password is required')
    .bail()
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be 8–128 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter')
    .matches(/\d/)
    .withMessage('Password must contain a number')

export const registerRules = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  body('email').trim().toLowerCase().isEmail().withMessage('A valid email is required').isLength({ max: 254 }),
  body('username')
    .isString()
    .withMessage('Username is required')
    .bail()
    .trim()
    .toLowerCase()
    .matches(USERNAME)
    .withMessage('Username must be 3–30 characters: letters, numbers, dots or underscores'),
  passwordRule('password'),
  body('role').not().exists().withMessage('Role cannot be chosen'),
  validate,
]

/** Accepts { identifier } (email or username) — or the older { email } shape. */
const identifierFromBody = (req, _res, next) => {
  if (req.body && req.body.identifier === undefined && typeof req.body.email === 'string') req.body.identifier = req.body.email
  next()
}

export const loginRules = [
  identifierFromBody,
  body('identifier').isString().withMessage('Enter your email or username').bail().trim().toLowerCase().isLength({ min: 3, max: 254 }).withMessage('Enter your email or username'),
  body('password').isString().withMessage('Password is required').bail().notEmpty().withMessage('Password is required').isLength({ max: 128 }),
  body('remember').optional().isBoolean().toBoolean(),
  validate,
]

export const forgotPasswordRules = [body('email').trim().toLowerCase().isEmail().withMessage('A valid email is required'), validate]

export const resetPasswordRules = [
  body('token').isString().matches(/^[a-f0-9]{64}$/).withMessage('This reset link is invalid'),
  passwordRule('password'),
  validate,
]

/* ─────────────── Products ─────────────── */

export const listProductsRules = [
  query('q').optional().isString().trim().isLength({ max: 100 }),
  query(['category', 'type', 'size', 'color']).optional().isString().trim().isLength({ max: 300 }),
  query(['minPrice', 'maxPrice']).optional().isFloat({ min: 0 }).toFloat(),
  query(['featured', 'isNew', 'onSale', 'trending', 'bestseller', 'inStock']).optional().isBoolean().toBoolean(),
  query('sort').optional().isIn(SORTS).withMessage(`sort must be one of: ${SORTS.join(', ')}`),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be 1–100').toInt(),
  validate,
]

export const productIdRules = [idOrSlug, validate]

const productFields = (optional) => {
  const field = (chain) => (optional ? chain.optional() : chain)
  return [
    field(body('name')).trim().isLength({ min: 2, max: 120 }).withMessage('Name must be 2–120 characters'),
    field(body('description')).trim().isLength({ min: 10, max: 2000 }).withMessage('Description must be 10–2000 characters'),
    field(body('price')).isFloat({ min: 0, max: 100000 }).withMessage('Price must be a positive number').toFloat(),
    body('discountPrice')
      .optional({ values: 'null' })
      .isFloat({ min: 0 })
      .withMessage('Discount price must be a positive number')
      .toFloat()
      .custom((value, { req }) => req.body.price === undefined || value < Number(req.body.price))
      .withMessage('Discount price must be lower than the price'),
    field(body('category')).isString().trim().notEmpty().withMessage('Category (id or slug) is required'),
    body('subcategory').optional().isString().trim().toLowerCase().isLength({ max: 40 }),
    field(body('images')).isArray({ min: 1, max: 10 }).withMessage('Provide 1–10 images'),
    body('images.*.url').isURL({ protocols: ['http', 'https'], require_protocol: true, require_tld: false }).withMessage('Image url must be a valid http(s) URL'),
    body('images.*.alt').optional().isString().trim().isLength({ max: 150 }),
    field(body('sizes')).isArray({ min: 1, max: 20 }).withMessage('Provide at least one size'),
    body('sizes.*').isString().trim().notEmpty().isLength({ max: 20 }),
    field(body('colors')).isArray({ min: 1, max: 20 }).withMessage('Provide at least one colour'),
    body('colors.*.name').isString().trim().notEmpty().isLength({ max: 30 }),
    body('colors.*.hex').matches(/^#[0-9a-fA-F]{6}$/).withMessage('Colour hex must look like #a1b2c3'),
    body('stock').optional().isArray({ max: 20 }),
    body('stock.*.size').isString().trim().notEmpty(),
    body('stock.*.quantity').isInt({ min: 0, max: 100000 }).withMessage('Stock quantity must be a whole number ≥ 0').toInt(),
    body('details').optional().isArray({ max: 20 }),
    body('details.*').isString().trim().isLength({ max: 200 }),
    body(['isFeatured', 'isNewArrival', 'isTrending', 'isBestseller']).optional().isBoolean().toBoolean(),
    body('badge').optional().isString().trim().isLength({ max: 30 }),
    body('sku').optional().isString().trim().isLength({ max: 40 }),
  ]
}

export const createProductRules = [...productFields(false), validate]
export const updateProductRules = [idOrSlug, ...productFields(true), validate]

/* ─────────────── Categories ─────────────── */

export const createCategoryRules = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters'),
  body('description').optional().isString().trim().isLength({ max: 500 }),
  body('image').optional({ values: 'falsy' }).isURL({ protocols: ['http', 'https'], require_protocol: true, require_tld: false }).withMessage('Image must be a valid URL'),
  body('sortOrder').optional().isInt({ min: 0, max: 1000 }).toInt(),
  body('isActive').optional().isBoolean().toBoolean(),
  validate,
]

/* ─────────────── Cart ─────────────── */

const cartItemFields = (prefix = '') => [
  body(`${prefix}productId`).isMongoId().withMessage('productId must be a valid id'),
  body(`${prefix}size`).isString().trim().notEmpty().withMessage('size is required').isLength({ max: 20 }),
  body(`${prefix}color`).isString().trim().notEmpty().withMessage('color is required').isLength({ max: 30 }),
  body(`${prefix}quantity`).optional().isInt({ min: 1, max: 10 }).withMessage('quantity must be 1–10').toInt(),
]

export const addToCartRules = [...cartItemFields(), validate]

export const buyNowRules = [
  ...cartItemFields(),
  body('shippingMethod').optional().isIn(['standard', 'express']).withMessage('shippingMethod must be standard or express'),
  validate,
]

/** Optional "Buy Now" line on order creation — only checked when present. */
const buyNowOrderFields = () => {
  const present = () => body('buyNow').exists()
  return [
    body('buyNow').optional().isObject().withMessage('buyNow must be an object'),
    body('buyNow.productId').if(present()).isMongoId().withMessage('buyNow.productId must be a valid id'),
    body('buyNow.size').if(present()).isString().trim().notEmpty().withMessage('buyNow.size is required').isLength({ max: 20 }),
    body('buyNow.color').if(present()).isString().trim().notEmpty().withMessage('buyNow.color is required').isLength({ max: 30 }),
    body('buyNow.quantity').if(present()).optional().isInt({ min: 1, max: 10 }).withMessage('buyNow.quantity must be 1–10').toInt(),
  ]
}

export const updateCartItemRules = [
  mongoId('itemId'),
  body('quantity').isInt({ min: 1, max: 10 }).withMessage('quantity must be 1–10').toInt(),
  validate,
]

export const cartItemIdRules = [mongoId('itemId'), validate]

export const mergeCartRules = [
  body('items').isArray({ max: 50 }).withMessage('items must be an array (max 50)'),
  ...cartItemFields('items.*.'),
  validate,
]

/* ─────────────── Wishlist ─────────────── */

export const addToWishlistRules = [mongoId('productId', body), validate]
export const wishlistProductIdRules = [mongoId('productId'), validate]

/* ─────────────── Orders ─────────────── */

export const createOrderRules = [
  body('shippingAddress').isObject().withMessage('shippingAddress is required'),
  body('shippingAddress.fullName').trim().isLength({ min: 2, max: 80 }).withMessage('Full name is required'),
  body('shippingAddress.line1').trim().isLength({ min: 3, max: 120 }).withMessage('Address line 1 is required'),
  body('shippingAddress.line2').optional().isString().trim().isLength({ max: 120 }),
  body('shippingAddress.city').trim().isLength({ min: 2, max: 60 }).withMessage('City is required'),
  body('shippingAddress.state').optional().isString().trim().isLength({ max: 60 }),
  body('shippingAddress.postalCode').trim().matches(/^[A-Za-z0-9 -]{3,12}$/).withMessage('A valid postal code is required'),
  body('shippingAddress.country').trim().isLength({ min: 2, max: 60 }).withMessage('Country is required'),
  body('shippingAddress.phone').trim().matches(/^\+?[0-9 ()-]{7,20}$/).withMessage('A valid phone number is required'),
  body('notes').optional().isString().trim().isLength({ max: 500 }),
  body('email').optional({ values: 'falsy' }).trim().toLowerCase().isEmail().withMessage('A valid email is required'),
  body('shippingMethod').optional().isIn(['standard', 'express']).withMessage('shippingMethod must be standard or express'),
  body('paymentMethod').optional().isIn(['cod', 'razorpay']).withMessage('paymentMethod must be cod or razorpay'),
  body('saveAddress').optional().isBoolean().toBoolean(),
  ...buyNowOrderFields(),
  // Client-sent money fields are ignored — reject them loudly so integrations don't rely on them
  body(['totalPrice', 'itemsPrice', 'shippingPrice', 'items']).not().exists().withMessage('Totals and items are calculated by the server'),
  validate,
]

export const orderIdRules = [mongoId('id'), validate]

export const listOrdersRules = [
  query('all').optional().isBoolean().toBoolean(),
  query('status').optional().isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validate,
]

/* ─────────────── Reviews ─────────────── */

export const listReviewsRules = [
  idOrSlug,
  query('rating').optional().isInt({ min: 1, max: 5 }).toInt(),
  query('sort').optional().isIn(['newest', 'highest', 'lowest', 'helpful']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
  validate,
]

export const createReviewRules = [
  idOrSlug,
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1–5').toInt(),
  body('title').trim().isLength({ min: 3, max: 100 }).withMessage('Title must be 3–100 characters'),
  body('comment').trim().isLength({ min: 20, max: 2000 }).withMessage('Review must be 20–2000 characters'),
  body('size').optional().isString().trim().isLength({ max: 20 }),
  body('fit').optional().isIn(['', 'Runs small', 'True to size', 'Runs large']),
  validate,
]

export const reviewIdRules = [mongoId('id'), validate]


export const cancelOrderRules = [
  mongoId('id'),
  body('reason').optional().isString().trim().isLength({ max: 200 }),
  validate,
]

export const updateOrderStatusRules = [
  mongoId('id'),
  body('status').isIn(['confirmed', 'processing', 'shipped', 'delivered', 'cancelled']).withMessage('Invalid status'),
  body('note').optional().isString().trim().isLength({ max: 200 }),
  validate,
]

/* ─────────────── Profile ─────────────── */

const PHONE = /^\+?[0-9 ()-]{7,20}$/
const POSTAL = /^[A-Za-z0-9 -]{3,12}$/

/** Address field rules. `when` (optional) makes the whole block conditional — it must come first in each chain. */
const addressRules = (prefix, when) => {
  const field = (name) => (when ? body(`${prefix}.${name}`).if(when) : body(`${prefix}.${name}`))
  return [
    field('fullName').trim().isLength({ min: 2, max: 80 }).withMessage('Full name is required'),
    field('line1').trim().isLength({ min: 3, max: 120 }).withMessage('Address line 1 is required'),
    field('line2').optional().isString().trim().isLength({ max: 120 }),
    field('city').trim().isLength({ min: 2, max: 60 }).withMessage('City is required'),
    field('state').optional().isString().trim().isLength({ max: 60 }),
    field('postalCode').trim().matches(POSTAL).withMessage('A valid postal code is required'),
    field('country').trim().isLength({ min: 2, max: 60 }).withMessage('Country is required'),
    field('phone').trim().matches(PHONE).withMessage('A valid phone number is required'),
  ]
}

const hasAddress = (_value, { req }) => req.body.address !== undefined && req.body.address !== null

export const updateProfileRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  body('email').optional().trim().toLowerCase().isEmail().withMessage('A valid email is required'),
  body('username').optional().isString().trim().toLowerCase().matches(USERNAME).withMessage('Username must be 3–30 characters: letters, numbers, dots or underscores'),
  body('phone').optional({ values: 'falsy' }).trim().matches(PHONE).withMessage('A valid phone number is required'),
  body('address').optional({ values: 'null' }).isObject().withMessage('address must be an object'),
  ...addressRules('address', hasAddress),
  body(['role', 'password', 'passwordChangedAt']).not().exists().withMessage('This field cannot be changed here'),
  validate,
]

export const changePasswordRules = [
  body('currentPassword').isString().withMessage('Current password is required').bail().notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isString()
    .withMessage('New password is required')
    .bail()
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be 8–128 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter')
    .matches(/\d/)
    .withMessage('Password must contain a number'),
  validate,
]

/* ─────────────── Coupons & wishlist → cart ─────────────── */

export const applyCouponRules = [
  body('code').isString().trim().toUpperCase().matches(/^[A-Z0-9_-]{3,30}$/).withMessage('Enter a valid discount code'),
  validate,
]

export const moveToCartRules = [
  mongoId('productId'),
  body('size').isString().trim().notEmpty().withMessage('Please choose a size'),
  body('color').isString().trim().notEmpty().withMessage('Please choose a colour'),
  body('quantity').optional().isInt({ min: 1, max: 10 }).toInt(),
  validate,
]

export const cartQueryRules = [query('shippingMethod').optional().isIn(['standard', 'express']), validate]

/* ─────────────── Payments ─────────────── */

export const createPaymentOrderRules = [mongoId('orderId', body), validate]

export const verifyPaymentRules = [
  mongoId('orderId', body),
  body(['razorpay_order_id', 'razorpay_payment_id']).isString().trim().matches(/^[A-Za-z0-9_]{6,60}$/).withMessage('Invalid payment reference'),
  body('razorpay_signature').isString().trim().matches(/^[a-f0-9]{64}$/i).withMessage('Invalid payment signature'),
  validate,
]

/* ─────────────── Admin ─────────────── */

const pageRules = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be 1–100').toInt(),
]
const searchRule = query('q').optional().isString().trim().isLength({ max: 100 })

export const adminStatsRules = [query('days').optional().isInt({ min: 7, max: 365 }).withMessage('days must be 7–365').toInt(), validate]

export const adminProductsRules = [
  searchRule,
  query('category').optional().isString().trim().toLowerCase().matches(/^[a-z0-9-]{1,60}$/),
  query('stock').optional().isIn(['in', 'low', 'out']),
  query('sort').optional().isIn(['newest', 'name', 'price-asc', 'price-desc', 'stock-asc', 'stock-desc']),
  ...pageRules,
  validate,
]

export const updateStockRules = [
  mongoId('id'),
  body('stock').isArray({ min: 1, max: 30 }).withMessage('stock must be a non-empty array'),
  body('stock.*.size').isString().trim().notEmpty().withMessage('Each stock entry needs a size'),
  body('stock.*.quantity').isInt({ min: 0, max: 100000 }).withMessage('Quantities must be whole numbers ≥ 0').toInt(),
  validate,
]

export const adminOrdersRules = [
  searchRule,
  query('status').optional().isIn(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
  query('paymentStatus').optional().isIn(['unpaid', 'paid', 'failed', 'refunded']),
  query('paymentMethod').optional().isIn(['cod', 'razorpay']),
  query(['from', 'to']).optional().isISO8601({ strict: true }).withMessage('Dates must be YYYY-MM-DD').bail().isLength({ min: 10, max: 10 }),
  query('sort').optional().isIn(['newest', 'oldest', 'total-desc', 'total-asc']),
  ...pageRules,
  validate,
]

export const adminCustomersRules = [searchRule, query('sort').optional().isIn(['newest', 'name', 'spent', 'orders']), ...pageRules, validate]

export const adminIdRules = [mongoId('id'), validate]

export const updateCategoryRules = [
  mongoId('id'),
  body('name').optional().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters'),
  body('description').optional().isString().trim().isLength({ max: 500 }),
  body('image').optional({ values: 'falsy' }).isURL({ protocols: ['http', 'https'], require_protocol: true, require_tld: false }).withMessage('Image must be a valid URL'),
  body('sortOrder').optional().isInt({ min: 0, max: 1000 }).toInt(),
  body('isActive').optional().isBoolean().toBoolean(),
  validate,
]
