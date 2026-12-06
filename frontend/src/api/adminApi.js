import { api, unwrap } from './client'

/** Admin-only endpoints (the API rejects non-admins with 401/403). */
export const adminApi = {
  stats: (days = 30) => api.get('/admin/stats', { params: { days } }).then(unwrap),

  products: (params) => api.get('/admin/products', { params }).then(unwrap),
  product: (id) => api.get(`/products/${id}`).then(unwrap),
  createProduct: (body) => api.post('/products', body).then(unwrap),
  updateProduct: (id, body) => api.put(`/products/${id}`, body).then(unwrap),
  deleteProduct: (id) => api.delete(`/products/${id}`).then(unwrap),
  updateStock: (id, stock) => api.patch(`/admin/products/${id}/stock`, { stock }).then(unwrap),
  uploadImages: (files, onProgress) => {
    const form = new FormData()
    for (const f of files) form.append('images', f)
    return api
      .post('/admin/uploads', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
        onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
      })
      .then(unwrap)
  },

  categories: () => api.get('/admin/categories').then(unwrap),
  createCategory: (body) => api.post('/categories', body).then(unwrap),
  updateCategory: (id, body) => api.put(`/categories/${id}`, body).then(unwrap),
  deleteCategory: (id) => api.delete(`/categories/${id}`).then(unwrap),

  orders: (params) => api.get('/admin/orders', { params }).then(unwrap),
  order: (id) => api.get(`/admin/orders/${id}`).then(unwrap),
  updateOrderStatus: (id, status, note) => api.patch(`/orders/${id}/status`, { status, note }).then(unwrap),
  cancelOrder: (id, reason) => api.post(`/orders/${id}/cancel`, { reason }).then(unwrap),

  customers: (params) => api.get('/admin/customers', { params }).then(unwrap),
  customer: (id) => api.get(`/admin/customers/${id}`).then(unwrap),
}
