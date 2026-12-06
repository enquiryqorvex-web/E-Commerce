import mongoose from 'mongoose'
import { matchedData } from 'express-validator'
import { Order } from '../models/Order.js'
import { Product } from '../models/Product.js'
import { User } from '../models/User.js'
import { Category } from '../models/Category.js'
import { ApiError } from '../utils/ApiError.js'
import { escapeRegex, roundMoney, sendSuccess } from '../utils/helpers.js'
import { config } from '../config/env.js'
import { saveProductImages } from '../middleware/upload.js'

const LOW = () => config.lowStockThreshold
const ACTIVE = { status: { $ne: 'cancelled' } }
const DAY = 24 * 60 * 60 * 1000

const pageMeta = (page, limit, total) => ({ page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) })

/* ═══════════════ Dashboard ═══════════════ */

/** GET /api/admin/stats?days=30 — everything the overview needs in one request. */
export const getStats = async (req, res) => {
  const { days = 30 } = matchedData(req, { locations: ['query'] })
  const now = new Date()
  const since = new Date(now.getTime() - days * DAY)
  const previousSince = new Date(since.getTime() - days * DAY)
  const threshold = LOW()

  const [
    totals,
    periodTotals,
    previousTotals,
    byStatus,
    productsTotal,
    customersTotal,
    newCustomers,
    previousNewCustomers,
    dailyCustomers,
    lowStock,
    outOfStockCount,
    recentOrders,
    daily,
    topProducts,
    byCategory,
  ] = await Promise.all([
    Order.aggregate([{ $match: ACTIVE }, { $group: { _id: null, revenue: { $sum: '$totalPrice' }, orders: { $sum: 1 }, units: { $sum: { $sum: '$items.quantity' } } } }]),
    Order.aggregate([{ $match: { ...ACTIVE, createdAt: { $gte: since } } }, { $group: { _id: null, revenue: { $sum: '$totalPrice' }, orders: { $sum: 1 }, units: { $sum: { $sum: '$items.quantity' } } } }]),
    Order.aggregate([{ $match: { ...ACTIVE, createdAt: { $gte: previousSince, $lt: since } } }, { $group: { _id: null, revenue: { $sum: '$totalPrice' }, orders: { $sum: 1 }, units: { $sum: { $sum: '$items.quantity' } } } }]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Product.countDocuments(),
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'user', createdAt: { $gte: since } }),
    User.countDocuments({ role: 'user', createdAt: { $gte: previousSince, $lt: since } }),
    User.aggregate([
      { $match: { role: 'user', createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    ]),
    Product.find({ stock: { $elemMatch: { quantity: { $lte: threshold } } } })
      .select('name slug images stock')
      .lean(),
    Product.countDocuments({ 'stock.quantity': { $not: { $gt: 0 } } }),
    Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email').lean(),
    Order.aggregate([
      { $match: { ...ACTIVE, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$totalPrice' }, orders: { $sum: 1 }, units: { $sum: { $sum: '$items.quantity' } } } },
    ]),
    Order.aggregate([
      { $match: ACTIVE },
      { $unwind: '$items' },
      { $group: { _id: '$items.product', name: { $first: '$items.name' }, slug: { $first: '$items.slug' }, units: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } },
      { $sort: { units: -1, revenue: -1 } },
      { $limit: 5 },
    ]),
    Order.aggregate([
      { $match: ACTIVE },
      { $unwind: '$items' },
      { $lookup: { from: 'products', localField: 'items.product', foreignField: '_id', as: 'p' } },
      { $unwind: { path: '$p', preserveNullAndEmptyArrays: true } },
      { $lookup: { from: 'categories', localField: 'p.category', foreignField: '_id', as: 'c' } },
      { $unwind: { path: '$c', preserveNullAndEmptyArrays: true } },
      { $group: { _id: { $ifNull: ['$c.name', 'Archived products'] }, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } },
      { $sort: { revenue: -1 } },
    ]),
  ])

  // Fill every day in the range so the chart has a continuous axis
  const dailyMap = new Map(daily.map((d) => [d._id, d]))
  const customerMap = new Map(dailyCustomers.map((d) => [d._id, d.count]))
  const salesSeries = Array.from({ length: days }, (_, i) => {
    const date = new Date(now.getTime() - (days - 1 - i) * DAY).toISOString().slice(0, 10)
    const d = dailyMap.get(date)
    return { date, revenue: roundMoney(d?.revenue ?? 0), orders: d?.orders ?? 0, units: d?.units ?? 0, customers: customerMap.get(date) ?? 0 }
  })

  const statusCounts = Object.fromEntries(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => [s, 0]))
  byStatus.forEach((s) => {
    statusCounts[s._id] = s.count
  })

  const period = periodTotals[0] ?? { revenue: 0, orders: 0, units: 0 }
  const previous = previousTotals[0] ?? { revenue: 0, orders: 0, units: 0 }
  const aov = (t) => (t.orders ? roundMoney(t.revenue / t.orders) : 0)
  const change = (cur, prev) => (prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : null)

  const lowStockItems = lowStock
    .map((p) => ({
      id: p._id,
      name: p.name,
      slug: p.slug,
      image: p.images?.[0]?.url ?? '',
      sizes: p.stock.filter((s) => s.quantity <= threshold).map((s) => ({ size: s.size, quantity: s.quantity })),
      totalStock: p.stock.reduce((a, s) => a + s.quantity, 0),
    }))
    .sort((a, b) => a.totalStock - b.totalStock)

  sendSuccess(res, {
    currency: config.currency,
    rangeDays: days,
    lowStockThreshold: threshold,
    totals: {
      revenue: roundMoney(totals[0]?.revenue ?? 0),
      orders: totals[0]?.orders ?? 0,
      products: productsTotal,
      customers: customersTotal,
      pendingOrders: statusCounts.pending + statusCounts.confirmed,
      lowStockProducts: lowStockItems.length,
      outOfStockProducts: outOfStockCount,
      averageOrderValue: totals[0]?.orders ? roundMoney(totals[0].revenue / totals[0].orders) : 0,
      unitsSold: totals[0]?.units ?? 0,
    },
    period: {
      revenue: roundMoney(period.revenue),
      orders: period.orders,
      units: period.units,
      averageOrderValue: aov(period),
      previousRevenue: roundMoney(previous.revenue),
      newCustomers,
      customersChange: change(newCustomers, previousNewCustomers),
      unitsChange: change(period.units, previous.units),
      averageOrderValueChange: change(aov(period), aov(previous)),
      revenueChange: change(period.revenue, previous.revenue),
      ordersChange: change(period.orders, previous.orders),
    },
    ordersByStatus: statusCounts,
    salesSeries,
    topProducts: topProducts.map((p) => ({ id: p._id, name: p.name, slug: p.slug, units: p.units, revenue: roundMoney(p.revenue) })),
    revenueByCategory: byCategory.map((c) => ({ category: c._id, revenue: roundMoney(c.revenue) })),
    lowStock: lowStockItems.slice(0, 8),
    recentOrders: recentOrders.map((o) => ({
      id: o._id,
      orderNumber: o.orderNumber,
      customer: o.user ? { name: o.user.name, email: o.user.email } : { name: 'Deleted account', email: '' },
      total: o.totalPrice,
      status: o.status,
      paymentStatus: o.paymentStatus,
      itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
      createdAt: o.createdAt,
    })),
  })
}

/* ═══════════════ Products & inventory ═══════════════ */

const PRODUCT_SORTS = {
  newest: { createdAt: -1, _id: 1 },
  name: { name: 1 },
  'price-asc': { finalPrice: 1 },
  'price-desc': { finalPrice: -1 },
  'stock-asc': { totalStock: 1, name: 1 },
  'stock-desc': { totalStock: -1, name: 1 },
}

/** GET /api/admin/products — search, category, stock state, sort, paginate. */
export const listProducts = async (req, res) => {
  const q = matchedData(req, { locations: ['query'] })
  const page = q.page ?? 1
  const limit = q.limit ?? 20
  const threshold = LOW()
  const match = {}

  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i')
    match.$or = [{ name: rx }, { sku: rx }, { subcategory: rx }]
  }
  if (q.category) {
    const category = await Category.findOne({ slug: q.category })
    match.category = category?._id ?? new mongoose.Types.ObjectId() // unknown → no results
  }
  if (q.stock === 'out') match['stock.quantity'] = { $not: { $gt: 0 } }
  if (q.stock === 'low') match.stock = { $elemMatch: { quantity: { $lte: threshold } } }
  if (q.stock === 'in') match.stock = { $not: { $elemMatch: { quantity: { $lte: threshold } } } }

  const [result] = await Product.aggregate([
    { $match: match },
    { $addFields: { totalStock: { $sum: '$stock.quantity' } } },
    {
      $facet: {
        items: [
          { $sort: PRODUCT_SORTS[q.sort ?? 'newest'] },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'category', pipeline: [{ $project: { name: 1, slug: 1 } }] } },
          { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
        ],
        total: [{ $count: 'n' }],
      },
    },
  ])

  const items = result.items.map((p) => ({
    id: p._id,
    name: p.name,
    slug: p.slug,
    sku: p.sku ?? '',
    image: p.images?.[0]?.url ?? '',
    category: p.category ? { id: p.category._id, name: p.category.name, slug: p.category.slug } : null,
    subcategory: p.subcategory,
    price: p.price,
    discountPrice: p.discountPrice,
    finalPrice: p.finalPrice,
    stock: p.stock,
    totalStock: p.totalStock,
    stockStatus: p.totalStock === 0 ? 'out' : p.stock.some((s) => s.quantity <= threshold) ? 'low' : 'in',
    isFeatured: p.isFeatured,
    isNewArrival: p.isNewArrival,
    rating: p.rating,
    numReviews: p.numReviews,
    createdAt: p.createdAt,
  }))

  sendSuccess(res, items, { meta: { ...pageMeta(page, limit, result.total[0]?.n ?? 0), lowStockThreshold: threshold } })
}

/** PATCH /api/admin/products/:id/stock — { stock: [{ size, quantity }] } (absolute quantities). */
export const updateStock = async (req, res) => {
  const product = await Product.findById(req.params.id)
  if (!product) throw ApiError.notFound('Product not found')

  for (const { size, quantity } of req.body.stock) {
    const entry = product.stock.find((s) => s.size === size)
    if (!entry) throw ApiError.badRequest(`Size "${size}" does not exist for ${product.name}`, [{ field: 'stock', message: `Unknown size ${size}` }])
    entry.quantity = quantity
  }
  await product.save()
  sendSuccess(res, {
    id: product._id,
    name: product.name,
    stock: product.stock,
    totalStock: product.totalStock,
  })
}

/** POST /api/admin/uploads — multipart "images" → public URLs. */
export const uploadImages = async (req, res) => {
  if (!req.files?.length) throw ApiError.badRequest('Choose at least one image to upload')
  const saved = await saveProductImages(req.files)
  const base = config.publicUrl || `${req.protocol}://${req.get('host')}`
  sendSuccess(res, saved.map((f) => ({ url: `${base}${f.path}`, size: f.size, type: f.type })), { status: 201 })
}

/* ═══════════════ Categories ═══════════════ */

/** GET /api/admin/categories — all categories (incl. inactive) with product counts. */
export const listCategories = async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }),
    Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ])
  const byId = new Map(counts.map((c) => [String(c._id), c.count]))
  sendSuccess(res, categories.map((c) => ({ ...c.toJSON(), productCount: byId.get(String(c._id)) ?? 0 })))
}

/* ═══════════════ Orders ═══════════════ */

/** GET /api/admin/orders — search (order no. / customer), filters, date range, paginate. */
export const listOrders = async (req, res) => {
  const q = matchedData(req, { locations: ['query'] })
  const page = q.page ?? 1
  const limit = q.limit ?? 20
  const filter = {}

  if (q.status) filter.status = q.status
  if (q.paymentStatus) filter.paymentStatus = q.paymentStatus
  if (q.paymentMethod) filter.paymentMethod = q.paymentMethod
  if (q.from || q.to) {
    filter.createdAt = {}
    if (q.from) filter.createdAt.$gte = new Date(`${q.from}T00:00:00.000Z`)
    if (q.to) filter.createdAt.$lte = new Date(`${q.to}T23:59:59.999Z`)
  }
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i')
    const users = await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id')
    filter.$or = [{ orderNumber: rx }, { email: rx }, { 'shippingAddress.fullName': rx }, { user: { $in: users } }]
  }

  const sort = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, 'total-desc': { totalPrice: -1 }, 'total-asc': { totalPrice: 1 } }[q.sort ?? 'newest']
  const [orders, total] = await Promise.all([
    Order.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate('user', 'name email'),
    Order.countDocuments(filter),
  ])
  sendSuccess(res, orders, { meta: pageMeta(page, limit, total) })
}

/** GET /api/admin/orders/:id — order with the customer's name & email. */
export const getOrder = async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email createdAt')
  if (!order) throw ApiError.notFound('Order not found')
  sendSuccess(res, order)
}

/* ═══════════════ Customers ═══════════════ */

/** "+44 20 7946 0018" → "•••• 0018" — admins see enough to verify, not to copy. */
const maskPhone = (phone) => (phone ? `•••• ${phone.replace(/\D/g, '').slice(-4)}` : '')

const customerStatsStages = [
  {
    $lookup: {
      from: 'orders',
      localField: '_id',
      foreignField: 'user',
      as: 'orders',
      pipeline: [{ $project: { totalPrice: 1, status: 1, createdAt: 1 } }],
    },
  },
  {
    $addFields: {
      orderCount: { $size: '$orders' },
      totalSpent: {
        $sum: { $map: { input: { $filter: { input: '$orders', cond: { $ne: ['$$this.status', 'cancelled'] } } }, in: '$$this.totalPrice' } },
      },
      lastOrderAt: { $max: '$orders.createdAt' },
    },
  },
]

/** GET /api/admin/customers — search by name/email, sort, paginate. */
export const listCustomers = async (req, res) => {
  const q = matchedData(req, { locations: ['query'] })
  const page = q.page ?? 1
  const limit = q.limit ?? 20
  const match = { role: 'user' }
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), 'i')
    match.$or = [{ name: rx }, { email: rx }]
  }
  const sort = { newest: { createdAt: -1 }, name: { name: 1 }, spent: { totalSpent: -1 }, orders: { orderCount: -1 } }[q.sort ?? 'newest']

  const [result] = await User.aggregate([
    { $match: match },
    {
      $facet: {
        items: [
          ...customerStatsStages,
          { $sort: { ...sort, _id: 1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          // Only what the list needs — never passwords, tokens or full addresses
          { $project: { name: 1, email: 1, createdAt: 1, orderCount: 1, totalSpent: 1, lastOrderAt: 1, city: '$address.city', country: '$address.country' } },
        ],
        total: [{ $count: 'n' }],
      },
    },
  ])

  sendSuccess(
    res,
    result.items.map(({ _id, totalSpent, ...rest }) => ({ id: _id, ...rest, totalSpent: roundMoney(totalSpent ?? 0) })),
    { meta: pageMeta(page, limit, result.total[0]?.n ?? 0) },
  )
}

/** GET /api/admin/customers/:id — profile summary + order history (no sensitive data). */
export const getCustomer = async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: 'user' })
  if (!user) throw ApiError.notFound('Customer not found')

  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(100)
  const active = orders.filter((o) => o.status !== 'cancelled')
  const totalSpent = roundMoney(active.reduce((s, o) => s + o.totalPrice, 0))

  sendSuccess(res, {
    customer: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: maskPhone(user.phone || user.address?.phone),
      location: [user.address?.city, user.address?.country].filter(Boolean).join(', '),
      memberSince: user.createdAt,
    },
    stats: {
      orderCount: orders.length,
      totalSpent,
      averageOrderValue: active.length ? roundMoney(totalSpent / active.length) : 0,
      lastOrderAt: orders[0]?.createdAt ?? null,
      cancelledOrders: orders.length - active.length,
    },
    orders: orders.map((o) => ({
      id: o._id,
      orderNumber: o.orderNumber,
      createdAt: o.createdAt,
      status: o.status,
      paymentStatus: o.paymentStatus,
      itemCount: o.items.reduce((s, i) => s + i.quantity, 0),
      total: o.totalPrice,
    })),
  })
}
