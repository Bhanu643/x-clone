import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { authCookieName } from '../utils/authToken.js'

export default async function requireAuth(request, _response, next) {
  const token = request.cookies?.[authCookieName]
  const secret = process.env.JWT_SECRET

  if (!token) return next(new AppError(401, 'Please sign in to continue.'))
  if (!secret) return next(new AppError(503, 'Authentication is not configured.'))

  try {
    const payload = jwt.verify(token, secret)
    const user = await User.findById(payload.sub)
    if (!user) return next(new AppError(401, 'Please sign in to continue.'))

    request.user = user
    next()
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return next(new AppError(401, 'Please sign in to continue.'))
    }
    next(error)
  }
}
