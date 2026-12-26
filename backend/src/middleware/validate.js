import { validationResult } from "express-validator";
import AppError from "../utils/AppError.js";

/**
 * Runs after express-validator chains; turns accumulated errors into a 422.
 */
export default function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return next(new AppError("Validation failed", 422, details));
}
