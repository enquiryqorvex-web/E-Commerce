/**
 * Operational error with an HTTP status. Thrown anywhere in a request and
 * turned into a JSON response by the error middleware.
 */
export class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.errors = errors
  }

  static badRequest(message = 'Bad request', errors) {
    return new ApiError(400, message, errors)
  }

  static unauthorized(message = 'Authentication required') {
    return new ApiError(401, message)
  }

  static forbidden(message = 'You do not have permission to perform this action') {
    return new ApiError(403, message)
  }

  static notFound(message = 'Resource not found') {
    return new ApiError(404, message)
  }

  static conflict(message = 'Conflict') {
    return new ApiError(409, message)
  }
}
