import { validationResult } from 'express-validator'
import { ApiError } from '../utils/ApiError.js'

/**
 * Runs after an express-validator chain. Responds 400 with field-level
 * messages: { errors: [{ field, message }] }.
 */
export const validate = (req, _res, next) => {
  const result = validationResult(req)
  if (result.isEmpty()) return next()

  const errors = result.array({ onlyFirstError: true }).map((e) => ({
    field: e.type === 'field' ? e.path : e.type,
    message: e.msg,
  }))
  throw ApiError.badRequest('Validation failed', errors)
}
