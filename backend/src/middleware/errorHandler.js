import AppError from "../utils/AppError.js";

/**
 * Converts known error shapes (Mongoose, JWT, Multer) into clean AppErrors,
 * then emits a consistent JSON error envelope.
 */
// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, _next) {
  let error = err;

  if (error.name === "CastError") {
    error = new AppError(`Invalid ${error.path}: ${error.value}`, 400);
  } else if (error.code === 11000) {
    const field = Object.keys(error.keyValue || {})[0] || "field";
    error = new AppError(`Duplicate value for ${field}`, 409);
  } else if (error.name === "ValidationError") {
    const details = Object.values(error.errors).map((e) => e.message);
    error = new AppError("Validation failed", 422, details);
  } else if (error.name === "JsonWebTokenError") {
    error = new AppError("Invalid authentication token", 401);
  } else if (error.name === "TokenExpiredError") {
    error = new AppError("Authentication token expired", 401);
  } else if (error.code === "LIMIT_FILE_SIZE") {
    error = new AppError("Uploaded file is too large", 413);
  } else if (!(error instanceof AppError)) {
    error = new AppError("Internal server error", 500);
  }

  const statusCode = error.statusCode || 500;
  const payload = {
    success: false,
    error: {
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    },
  };

  if (process.env.NODE_ENV !== "production" && statusCode >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(statusCode).json(payload);
}
