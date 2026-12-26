import AppError from "../utils/AppError.js";

/**
 * Ensures "not found" requests produce a JSON 404 instead of the HTML default.
 */
export default function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}
