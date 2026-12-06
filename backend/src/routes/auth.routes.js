import { Router } from 'express'
import { protect } from '../middleware/auth.js'
import { rateLimit } from '../middleware/security.js'
import { config } from '../config/env.js'
import {
  changePasswordRules,
  forgotPasswordRules,
  loginRules,
  registerRules,
  resetPasswordRules,
  updateProfileRules,
} from '../validators/index.js'
import {
  adminLogin,
  changePassword,
  forgotPassword,
  login,
  me,
  register,
  resetPassword,
  updateProfile,
} from '../controllers/auth.controller.js'

const router = Router()

// Brute-force protection on credential endpoints (relaxed under test)
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: config.isTest ? 1000 : 20 })
// The admin portal gets its own, stricter budget
const adminLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: config.isTest ? 1000 : 10, message: 'Too many sign-in attempts — please wait 15 minutes' })
const resetLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: config.isTest ? 1000 : 5, message: 'Too many reset requests — please try again later' })

router.post('/register', authLimiter, registerRules, register)
router.post('/login', authLimiter, loginRules, login)
router.post('/admin/login', adminLimiter, loginRules, adminLogin)
router.post('/forgot-password', resetLimiter, forgotPasswordRules, forgotPassword)
router.post('/reset-password', resetLimiter, resetPasswordRules, resetPassword)

router.get('/me', protect, me)
router.get('/profile', protect, me)
router.put('/profile', protect, updateProfileRules, updateProfile)
router.put('/change-password', protect, authLimiter, changePasswordRules, changePassword)

export default router
