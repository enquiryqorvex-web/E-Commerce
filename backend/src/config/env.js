import dotenv from 'dotenv'

dotenv.config({ quiet: true })

const isTest = process.env.NODE_ENV === 'test'

/** Reads a required variable or fails fast with a clear message. */
const required = (name) => {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}. Copy .env.example to .env and fill it in.`)
  }
  return value
}

const nodeEnv = process.env.NODE_ENV ?? 'development'
const jwtSecret = required('JWT_SECRET')

if (jwtSecret.length < 32 || jwtSecret === 'replace-with-a-long-random-secret') {
  const msg = 'JWT_SECRET must be a random string of at least 32 characters.'
  if (nodeEnv === 'production') throw new Error(msg)
  if (!isTest) console.warn(`⚠  ${msg}`)
}

/** Centralised, validated configuration. Never log this object. */
export const config = Object.freeze({
  env: nodeEnv,
  isProduction: nodeEnv === 'production',
  isTest,
  port: Number(process.env.PORT) || 5000,
  mongoUri: isTest ? process.env.MONGO_URI_TEST ?? 'mongodb://127.0.0.1:27017/vogue_test' : required('MONGO_URI'),
  jwtSecret,
  /** Session length without / with “Remember me”. */
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  jwtRememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN ?? '30d',
  currency: (process.env.STORE_CURRENCY ?? 'USD').toUpperCase(),
  /** A size at or below this quantity counts as low stock. */
  lowStockThreshold: Number(process.env.LOW_STOCK_THRESHOLD) || 3,
  /** Public base URL of this API (for uploaded image links). Defaults to the request host. */
  publicUrl: (process.env.PUBLIC_URL ?? '').replace(/\/$/, ''),
  /** Unpaid online orders release their reserved stock after this many minutes. */
  paymentWindowMinutes: Number(process.env.PAYMENT_WINDOW_MINUTES) || 30,
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID ?? '',
    keySecret: process.env.RAZORPAY_KEY_SECRET ?? '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? '',
    get enabled() {
      return Boolean(this.keyId && this.keySecret)
    },
  },
  clientUrls: (process.env.CLIENT_URL ?? 'http://localhost:5173')
    .split(',')
    .map((url) => url.trim().replace(/\/$/, ''))
    .filter(Boolean),
})
