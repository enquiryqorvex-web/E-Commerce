import { api, unwrap } from './client'

/** Thin wrappers around every backend endpoint. Each resolves to `{ data, meta? }`. */

export const authApi = {
  register: (body) => api.post('/auth/register', body).then(unwrap),
  login: (body) => api.post('/auth/login', body).then(unwrap),
  adminLogin: (body) => api.post('/auth/admin/login', body).then(unwrap),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then(unwrap),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }).then(unwrap),
  me: () => api.get('/auth/me').then(unwrap),
  updateProfile: (body) => api.put('/auth/profile', body).then(unwrap),
  changePassword: (body) => api.put('/auth/change-password', body).then(unwrap),
}

export const productsApi = {
  list: (params) => api.get('/products', { params }).then(unwrap),
  get: (idOrSlug) => api.get(`/products/${encodeURIComponent(idOrSlug)}`).then(unwrap),
  create: (body) => api.post('/products', body).then(unwrap),
  update: (id, body) => api.put(`/products/${id}`, body).then(unwrap),
  remove: (id) => api.delete(`/products/${id}`).then(unwrap),
}

export const categoriesApi = {
  list: () => api.get('/categories').then(unwrap),
  create: (body) => api.post('/categories', body).then(unwrap),
}

export const cartApi = {
  get: (params) => api.get('/cart', { params }).then(unwrap),
  add: (body) => api.post('/cart', body).then(unwrap),
  update: (itemId, quantity) => api.put(`/cart/${itemId}`, { quantity }).then(unwrap),
  remove: (itemId) => api.delete(`/cart/${itemId}`).then(unwrap),
  clear: () => api.delete('/cart').then(unwrap),
  merge: (items) => api.post('/cart/merge', { items }).then(unwrap),
  applyCoupon: (code) => api.post('/cart/coupon', { code }).then(unwrap),
  removeCoupon: () => api.delete('/cart/coupon').then(unwrap),
  /** Server-priced quote for buying one item right away (doesn't touch the bag). */
  buyNow: (body) => api.post('/cart/buy-now', body).then(unwrap),
}

export const wishlistApi = {
  get: () => api.get('/wishlist').then(unwrap),
  add: (productId) => api.post('/wishlist', { productId }).then(unwrap),
  remove: (productId) => api.delete(`/wishlist/${productId}`).then(unwrap),
  moveToCart: (productId, body) => api.post(`/wishlist/${productId}/move-to-cart`, body).then(unwrap),
}

export const ordersApi = {
  list: (params) => api.get('/orders', { params }).then(unwrap),
  get: (id) => api.get(`/orders/${id}`).then(unwrap),
  create: (body) => api.post('/orders', body).then(unwrap),
  cancel: (id, reason) => api.post(`/orders/${id}/cancel`, { reason }).then(unwrap),
}

export const paymentsApi = {
  config: () => api.get('/payments/config').then(unwrap),
  createRazorpayOrder: (orderId) => api.post('/payments/razorpay/order', { orderId }).then(unwrap),
  verifyRazorpay: (body) => api.post('/payments/razorpay/verify', body).then(unwrap),
}

export const reviewsApi = {
  list: (productIdOrSlug, params) =>
    api.get(`/products/${encodeURIComponent(productIdOrSlug)}/reviews`, { params }).then(unwrap),
  create: (productIdOrSlug, body) =>
    api.post(`/products/${encodeURIComponent(productIdOrSlug)}/reviews`, body).then(unwrap),
  remove: (id) => api.delete(`/reviews/${id}`).then(unwrap),
}
