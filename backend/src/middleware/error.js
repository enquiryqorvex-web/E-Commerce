import mongoose from 'mongoose'
import { config } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

/** 404 for any route that did not match. */
export const notFound = (req, _res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`))
}

/** Converts known library errors into clean ApiErrors. */
const normalise = (err) => {
  if (err instanceof ApiError) return err

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') return ApiError.badRequest('Malformed JSON in request body')
  if (err.type === 'entity.too.large') return new ApiError(413, 'Request body is too large')

  // Invalid ObjectId etc.
  if (err instanceof mongoose.Error.CastError) {
    return ApiError.badRequest(`Invalid value for ${err.path}`)
  }

  // Schema validation failures
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }))
    return ApiError.badRequest('Validation failed', errors)
  }

  // Duplicate unique key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue ?? err.keyPattern ?? {})[0] ?? 'field'
    return ApiError.conflict(`A record with this ${field} already exists`)
  }

  return null
}

// Express recognises error middleware by its 4 arguments.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  const known = normalise(err)
  const status = known?.statusCode ?? 500

  if (status >= 500 && !config.isTest) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}\n`, err)
  }

  res.status(status).json({
    success: false,
    // Never leak internal error messages or stack traces for unexpected errors
    message: known?.message ?? 'Something went wrong on our side. Please try again.',
    ...(known?.errors ? { errors: known.errors } : {}),
    ...(!config.isProduction && !known && status >= 500 ? { debug: err.message } : {}),
  })
}
