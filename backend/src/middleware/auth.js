import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { verifyToken } from "../utils/jwt.js";

/**
 * Verifies the Bearer JWT and attaches the current user to req.user.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) throw new AppError("Authentication required", 401);

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    throw new AppError("Invalid or expired authentication token", 401);
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) throw new AppError("User no longer exists", 401);

  req.user = user;
  next();
});

/**
 * Like `protect`, but never rejects: when a valid Bearer token is supplied the
 * matching user is attached to req.user, otherwise the request continues as an
 * anonymous one. Used by public endpoints that personalise their response
 * (e.g. exposing contact info only to the owner or an admin).
 */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (token) {
    try {
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id);
      if (user && user.isActive) req.user = user;
    } catch {
      // Invalid/expired token → treat as anonymous rather than failing.
    }
  }
  next();
});

/**
 * Restricts a route to one or more roles. Use after `protect`.
 */
export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new AppError("Authentication required", 401));
  if (!roles.includes(req.user.role)) {
    return next(new AppError("You do not have permission to perform this action", 403));
  }
  return next();
};

export default { protect, optionalAuth, authorize };
