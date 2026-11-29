import AppError from '../utils/AppError.js'

export function notFoundHandler(request, _response, next) {
  next(new AppError(404, `Route not found: ${request.method} ${request.path}`))
}

export function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return

  let statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500
  let message = statusCode >= 500 ? 'An unexpected server error occurred.' : error.message

  if (error.code === 11000) {
    statusCode = 409
    message = 'An account with that email or username already exists.'
  } else if (error.name === 'ValidationError' || error.name === 'CastError') {
    statusCode = 400
    message = 'The submitted data is invalid.'
  } else if (error.name === 'MulterError') {
    statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'Image must be 5 MB or smaller.'
        : 'The uploaded file is invalid.'
  } else if (error instanceof SyntaxError && 'body' in error) {
    statusCode = 400
    message = 'The request body must be valid JSON.'
  }

  if (statusCode >= 500 && !(error instanceof AppError)) {
    console.error(error)
  }

  response.status(statusCode).json({ error: message })
}
