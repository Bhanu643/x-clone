import AppError from '../utils/AppError.js'

const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export default function verifyOrigin(request, _response, next) {
  if (!unsafeMethods.has(request.method) || !request.get('origin')) return next()

  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => {
      try {
        return new URL(origin.trim()).origin
      } catch {
        return ''
      }
    })
    .filter(Boolean)

  if (!allowedOrigins.includes(request.get('origin'))) {
    return next(new AppError(403, 'Request origin is not allowed.'))
  }

  next()
}
