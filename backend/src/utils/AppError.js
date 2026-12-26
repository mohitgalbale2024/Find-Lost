/**
 * Operational error with an HTTP status code. Anything thrown that is not an
 * AppError is treated as a 500 by the centralised error handler.
 */
export default class AppError extends Error {
  constructor(message, statusCode = 500, details = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.isOperational = true;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}
