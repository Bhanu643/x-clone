import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import {
  finishGoogleAuth,
  getAuthProviders,
  getCurrentUser,
  login,
  logout,
  register,
  startGoogleAuth,
} from '../controllers/authController.js'
import requireAuth from '../middleware/requireAuth.js'
import validate from '../middleware/validate.js'
import { loginSchema, registerSchema } from '../validation/schemas.js'

const router = Router()
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Try again later.' },
})

router.post('/register', authRateLimit, validate(registerSchema), register)
router.post('/login', authRateLimit, validate(loginSchema), login)
router.post('/logout', requireAuth, logout)
router.get('/me', requireAuth, getCurrentUser)
router.get('/providers', getAuthProviders)
router.get('/google', startGoogleAuth)
router.get('/google/callback', finishGoogleAuth)

export default router
