import AppError from '../utils/AppError.js'

export default function validate(schema, property = 'body') {
  return (request, _response, next) => {
    const result = schema.safeParse(request[property])

    if (!result.success) {
      const message = result.error.issues[0]?.message || 'Invalid request.'
      return next(new AppError(400, message))
    }

    request[property] = result.data
    next()
  }
}
