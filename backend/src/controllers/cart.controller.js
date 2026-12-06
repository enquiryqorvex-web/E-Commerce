import { Cart } from '../models/Cart.js'
import { Product } from '../models/Product.js'
import { ApiError } from '../utils/ApiError.js'
import { sendSuccess } from '../utils/helpers.js'
import { MAX_QTY_PER_LINE, SHIPPING_METHODS, priceCart } from '../utils/pricing.js'
import { describeCoupon, evaluateCoupon, tryEvaluateCoupon } from '../services/coupon.service.js'

const PRODUCT_FIELDS = 'name slug price discountPrice finalPrice images sizes colors stock'

/** Loads (or lazily creates) the user's cart with product details. */
export const loadCart = async (userId) => {
  const cart = (await Cart.findOne({ user: userId })) ?? new Cart({ user: userId, items: [] })
  await cart.populate('items.product', PRODUCT_FIELDS)

  // Drop lines whose product has been deleted
  const before = cart.items.length
  cart.items = cart.items.filter((i) => i.product)
  if (cart.items.length !== before) await cart.save()
  return cart
}

/** Lines that can't be bought as they are (sold out / not enough stock / removed variant). */
export const findStockIssues = (cart) => {
  const issues = []
  const requested = new Map()
  for (const item of cart.items) {
    const key = `${item.product._id}:${item.size}`
    requested.set(key, (requested.get(key) ?? 0) + item.quantity)
  }
  for (const item of cart.items) {
    const p = item.product
    const available = p.stockFor(item.size)
    const wanted = requested.get(`${p._id}:${item.size}`)
    if (!p.sizes.includes(item.size)) {
      issues.push({ itemId: item._id, type: 'unavailable', message: `${p.name} is no longer available in size ${item.size}` })
    } else if (available === 0) {
      issues.push({ itemId: item._id, type: 'sold_out', available, message: `${p.name} (size ${item.size}) is sold out` })
    } else if (wanted > available) {
      issues.push({
        itemId: item._id,
        type: 'insufficient',
        available,
        message: `Only ${available} of ${p.name} in size ${item.size} left — please reduce the quantity`,
      })
    }
  }
  return issues
}

/** Lines for the pricing engine. */
export const pricingLines = (cart) =>
  cart.items.map((i) => ({ listPrice: i.product.price, unitPrice: i.product.finalPrice, quantity: i.quantity }))

/**
 * Shapes a cart for the client: live prices, stock, discount code, delivery
 * options and totals — all computed here, never by the client.
 */
export const formatCart = async (cart, { userId, shippingMethod = 'standard' } = {}) => {
  const lines = pricingLines(cart)
  const itemsPrice = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0)
  const couponResult = cart.couponCode
    ? await tryEvaluateCoupon(cart.couponCode, { userId: userId ?? cart.user, itemsPrice })
    : { coupon: null, error: null }

  const totals = priceCart(lines, { coupon: couponResult.coupon, shippingMethod })
  const issues = findStockIssues(cart)

  const items = cart.items.map((item) => {
    const p = item.product
    return {
      id: item._id,
      product: {
        id: p._id,
        name: p.name,
        slug: p.slug,
        image: p.images[0]?.url ?? '',
        price: p.price,
        discountPrice: p.discountPrice,
        finalPrice: p.finalPrice,
      },
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      available: p.stockFor(item.size),
      lineTotal: Math.round(p.finalPrice * item.quantity * 100) / 100,
      lineSavings: Math.round((p.price - p.finalPrice) * item.quantity * 100) / 100,
    }
  })

  return {
    items,
    ...totals,
    coupon: cart.couponCode
      ? {
          code: cart.couponCode,
          valid: Boolean(couponResult.coupon),
          description: couponResult.coupon ? describeCoupon(couponResult.coupon) : '',
          message: couponResult.error ?? '',
          discount: totals.couponDiscount,
        }
      : null,
    issues,
    canCheckout: items.length > 0 && issues.length === 0,
  }
}

const respond = async (req, res, cart, status = 200, extra = {}) =>
  sendSuccess(
    res,
    { ...(await formatCart(cart, { userId: req.user._id, shippingMethod: req.query.shippingMethod })), ...extra },
    { status },
  )

/** Validates a product/size/colour combination and returns the product. */
export const checkVariant = async ({ productId, size, color }) => {
  const product = await Product.findById(productId)
  if (!product) throw ApiError.notFound('Product not found')
  if (!product.sizes.includes(size)) {
    throw ApiError.badRequest(`Size "${size}" is not available for ${product.name}`)
  }
  if (!product.colors.some((c) => c.name === color)) {
    throw ApiError.badRequest(`Colour "${color}" is not available for ${product.name}`)
  }
  return product
}

/** Units of a product+size already in the cart, optionally excluding one line. */
const qtyInCart = (cart, productId, size, excludeItemId) =>
  cart.items
    .filter(
      (i) =>
        String(i.product._id ?? i.product) === String(productId) &&
        i.size === size &&
        String(i._id) !== String(excludeItemId),
    )
    .reduce((sum, i) => sum + i.quantity, 0)

/**
 * Adds units of a variant to a loaded cart (merging identical lines).
 * Throws a 400 if there isn't enough stock or the line limit is exceeded.
 * Returns true if a new line was created.
 */
export const addItemToCart = async (cart, { productId, size, color, quantity = 1 }) => {
  const product = await checkVariant({ productId, size, color })
  const inCart = qtyInCart(cart, productId, size)
  const available = product.stockFor(size) - inCart
  if (available < quantity) {
    throw ApiError.badRequest(
      available <= 0
        ? `${product.name} in size ${size} is out of stock${inCart ? ' (all remaining units are already in your cart)' : ''}`
        : `Only ${available} more of ${product.name} in size ${size} available`,
    )
  }

  const existing = cart.items.find(
    (i) => String(i.product._id ?? i.product) === String(productId) && i.size === size && i.color === color,
  )
  if (existing) {
    if (existing.quantity + quantity > MAX_QTY_PER_LINE) {
      throw ApiError.badRequest(`You can add up to ${MAX_QTY_PER_LINE} of one item`)
    }
    existing.quantity += quantity
  } else {
    cart.items.push({ product: productId, size, color, quantity })
  }
  await cart.save()
  await cart.populate('items.product', PRODUCT_FIELDS)
  return !existing
}

/**
 * A one-line cart for "Buy Now" that is never saved. It goes through the same
 * stock checks and pricing as the real cart, and leaves the customer's bag untouched.
 */
export const buildBuyNowCart = async (userId, { productId, size, color, quantity = 1 }) => {
  const product = await checkVariant({ productId, size, color })
  return { user: userId, couponCode: '', items: [{ _id: 'buy-now', product, size, color, quantity: Number(quantity) || 1 }] }
}

/** POST /api/cart/buy-now — server-priced quote for buying a single item right away. */
export const buyNowQuote = async (req, res) => {
  const cart = await buildBuyNowCart(req.user._id, req.body)
  sendSuccess(res, await formatCart(cart, { userId: req.user._id, shippingMethod: req.body.shippingMethod }))
}

/** GET /api/cart?shippingMethod=standard|express */
export const getCart = async (req, res) => {
  await respond(req, res, await loadCart(req.user._id))
}

/** POST /api/cart — add a product (merges with an identical line). */
export const addToCart = async (req, res) => {
  const cart = await loadCart(req.user._id)
  const created = await addItemToCart(cart, req.body)
  await respond(req, res, cart, created ? 201 : 200)
}

/** PUT /api/cart/:itemId — set a line's quantity. */
export const updateCartItem = async (req, res) => {
  const cart = await loadCart(req.user._id)
  const item = cart.items.id(req.params.itemId)
  if (!item) throw ApiError.notFound('Cart item not found')

  const available = item.product.stockFor(item.size) - qtyInCart(cart, item.product._id, item.size, item._id)
  if (req.body.quantity > available) {
    throw ApiError.badRequest(`Only ${Math.max(0, available)} of ${item.product.name} in size ${item.size} available`)
  }

  item.quantity = req.body.quantity
  await cart.save()
  await respond(req, res, cart)
}

/** DELETE /api/cart/:itemId */
export const removeCartItem = async (req, res) => {
  const cart = await loadCart(req.user._id)
  const item = cart.items.id(req.params.itemId)
  if (!item) throw ApiError.notFound('Cart item not found')
  item.deleteOne()
  await cart.save()
  await respond(req, res, cart)
}

/** DELETE /api/cart — empty the cart. */
export const clearCart = async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { items: [], couponCode: '' })
  await respond(req, res, await loadCart(req.user._id))
}

/** POST /api/cart/coupon — { code } */
export const applyCoupon = async (req, res) => {
  const cart = await loadCart(req.user._id)
  if (!cart.items.length) throw ApiError.badRequest('Add something to your bag before applying a code')
  const itemsPrice = pricingLines(cart).reduce((s, l) => s + l.unitPrice * l.quantity, 0)
  const { coupon } = await evaluateCoupon(req.body.code, { userId: req.user._id, itemsPrice })
  cart.couponCode = coupon.code
  await cart.save()
  await respond(req, res, cart)
}

/** DELETE /api/cart/coupon */
export const removeCoupon = async (req, res) => {
  const cart = await loadCart(req.user._id)
  cart.couponCode = ''
  await cart.save()
  await respond(req, res, cart)
}

/**
 * POST /api/cart/merge — merges a guest bag into the account cart after sign-in.
 * Invalid or out-of-stock lines are skipped; quantities are capped to stock.
 */
export const mergeCart = async (req, res) => {
  const cart = await loadCart(req.user._id)
  const skipped = []

  for (const line of req.body.items) {
    try {
      const product = await checkVariant(line)
      const available = Math.min(product.stockFor(line.size) - qtyInCart(cart, product._id, line.size), MAX_QTY_PER_LINE)
      const quantity = Math.min(line.quantity ?? 1, available)
      if (quantity <= 0) throw new Error('out of stock')

      const existing = cart.items.find(
        (i) => String(i.product._id ?? i.product) === String(product._id) && i.size === line.size && i.color === line.color,
      )
      if (existing) existing.quantity = Math.min(existing.quantity + quantity, MAX_QTY_PER_LINE)
      else cart.items.push({ product: product._id, size: line.size, color: line.color, quantity })
      await cart.populate('items.product', PRODUCT_FIELDS)
    } catch {
      skipped.push({ productId: line.productId, size: line.size })
    }
  }

  await cart.save()
  await cart.populate('items.product', PRODUCT_FIELDS)
  await respond(req, res, cart, 200, { skipped })
}

export { SHIPPING_METHODS }
