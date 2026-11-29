import jwt from 'jsonwebtoken'
import AppError from './AppError.js'

export const authCookieName = 'xclone_session'

export function getCookieOptions() {
  const production = process.env.NODE_ENV === 'production'

  return {
    httpOnly: true,
    secure: production,
    sameSite: production ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  }
}

export function createAuthToken(userId) {
  const secret = process.env.JWT_SECRET

  if (!secret || (process.env.NODE_ENV === 'production' && secret.length < 32)) {
    throw new AppError(503, 'Authentication is not configured.')
  }

  return jwt.sign({ sub: userId.toString() }, secret, { expiresIn: '7d' })
}
