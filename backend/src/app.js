import express from 'express'
import cors from 'cors'
import { config } from './config/env.js'
import routes from './routes/index.js'
import { sanitizeBody, securityHeaders } from './middleware/security.js'
import { errorHandler, notFound } from './middleware/error.js'
import { ApiError } from './utils/ApiError.js'
import { razorpayWebhook } from './controllers/payment.controller.js'
import { UPLOAD_ROOT } from './middleware/upload.js'

/** Builds the Express application (no network listener — see server.js). */
export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.set('query parser', 'simple') // never parse ?a[b]=c into objects

  app.use(securityHeaders)
  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin / server-to-server requests (no Origin header) and listed clients
        if (!origin || config.clientUrls.includes(origin)) return callback(null, true)
        callback(new ApiError(403, `Origin ${origin} is not allowed by CORS`))
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    }),
  )
  // Payment webhooks need the exact raw bytes to verify their signature — mount before the JSON parser
  app.post('/api/payments/razorpay/webhook', express.raw({ type: 'application/json', limit: '100kb' }), razorpayWebhook)

  app.use(express.json({ limit: '100kb' }))
  app.use(sanitizeBody)

  // Uploaded product images — static, never executed, cacheable, embeddable by the storefront
  app.use(
    '/uploads',
    express.static(UPLOAD_ROOT, {
      index: false,
      dotfiles: 'deny',
      maxAge: '30d',
      setHeaders: (res) => {
        res.set('Cross-Origin-Resource-Policy', 'cross-origin')
        res.set('Content-Security-Policy', "default-src 'none'")
      },
    }),
  )

  app.get('/', (_req, res) => res.json({ name: 'AVENZA API', docs: '/api/health' }))
  app.use('/api', routes)

  app.use(notFound)
  app.use(errorHandler)
  return app
}
