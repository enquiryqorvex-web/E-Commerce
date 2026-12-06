import { ApiError } from '../utils/ApiError.js'

/**
 * Removes keys starting with "$" or containing "." from request bodies to
 * block MongoDB operator injection (e.g. { "email": { "$gt": "" } }).
 * Query strings use Express 5's "simple" parser, which never produces objects.
 */
const strip = (value) => {
  if (Array.isArray(value)) return value.map(strip)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !key.startsWith('$') && !key.includes('.'))
        .map(([key, v]) => [key, strip(v)]),
    )
  }
  return value
}

export const sanitizeBody = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') req.body = strip(req.body)
  next()
}

/** Minimal security headers (no extra dependency). */
export const securityHeaders = (_req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Resource-Policy': 'same-site',
  })
  next()
}

/**
 * Small in-memory fixed-window rate limiter (per IP) for sensitive routes
 * such as login. For multi-instance deployments use a shared store.
 */
export const rateLimit = ({ windowMs = 15 * 60 * 1000, max = 20, message = 'Too many attempts — please try again later' } = {}) => {
  const hits = new Map()

  const sweep = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of hits) if (entry.reset <= now) hits.delete(key)
  }, windowMs)
  sweep.unref()

  return (req, res, next) => {
    const now = Date.now()
    const key = req.ip
    const entry = hits.get(key)
    if (!entry || entry.reset <= now) {
      hits.set(key, { count: 1, reset: now + windowMs })
      return next()
    }
    entry.count += 1
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)))
      throw new ApiError(429, message)
    }
    next()
  }
}
