import jwt from 'jsonwebtoken'
import { config } from '../config/env.js'
import { User } from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'

const readToken = (req) => {
  const header = req.get('authorization') ?? ''
  const [scheme, token] = header.split(' ')
  return scheme?.toLowerCase() === 'bearer' && token ? token : null
}

const verify = async (token) => {
  let payload
  try {
    payload = jwt.verify(token, config.jwtSecret)
  } catch (err) {
    throw ApiError.unauthorized(
      err.name === 'TokenExpiredError' ? 'Your session has expired — please sign in again' : 'Invalid authentication token',
    )
  }
  const user = await User.findById(payload.sub).select('+passwordChangedAt')
  if (!user) throw ApiError.unauthorized('The account for this token no longer exists')
  // Tokens issued before a password change are no longer valid
  if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime()) {
    throw ApiError.unauthorized('Your password was changed — please sign in again')
  }
  return user
}

/** Requires a valid `Authorization: Bearer <token>` header. Sets `req.user`. */
export const protect = async (req, _res, next) => {
  const token = readToken(req)
  if (!token) throw ApiError.unauthorized('Authentication required — please sign in')
  req.user = await verify(token)
  next()
}

/** Attaches `req.user` when a valid token is present; never rejects. */
export const optionalAuth = async (req, _res, next) => {
  const token = readToken(req)
  if (token) {
    try {
      req.user = await verify(token)
    } catch {
      req.user = undefined
    }
  }
  next()
}

/** Must run after `protect`. Allows admins only. */
export const adminOnly = (req, _res, next) => {
  if (req.user?.role !== 'admin') throw ApiError.forbidden('Admin access required')
  next()
}
