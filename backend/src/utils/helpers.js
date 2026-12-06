import jwt from 'jsonwebtoken'
import { config } from '../config/env.js'

/** Signs a JWT for a user id (payload carries only the id). “Remember me” issues a longer session. */
export const signToken = (userId, remember = false) =>
  jwt.sign({ sub: String(userId) }, config.jwtSecret, {
    expiresIn: remember ? config.jwtRememberExpiresIn : config.jwtExpiresIn,
  })

/** Escapes user input before using it inside a RegExp. */
export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** "Rosa Floral Wrap Dress" → "rosa-floral-wrap-dress" */
export const slugify = (value) =>
  value
    .toString()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Uniform success envelope. */
export const sendSuccess = (res, data, { status = 200, meta } = {}) =>
  res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) })

/** Splits "a,b,c" (or repeated params) into a clean array. */
export const toList = (value) =>
  (Array.isArray(value) ? value : String(value ?? '').split(','))
    .map((v) => String(v).trim())
    .filter(Boolean)

/** Rounds money to 2 decimals. */
export const roundMoney = (n) => Math.round(n * 100) / 100

const moneyFormatter = () =>
  new Intl.NumberFormat((process.env.STORE_CURRENCY || 'USD').toUpperCase() === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency: process.env.STORE_CURRENCY || 'USD' })

/** 150 → "$150.00" (store currency). */
export const formatMoney = (n) => moneyFormatter().format(n)
