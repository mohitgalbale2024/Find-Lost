import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { signToken } from "../utils/jwt.js";

function authResponse(user) {
  const token = signToken({ id: user._id, role: user.role });
  return { token, user };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) throw new AppError("An account with that email already exists", 409);

  const user = await User.create({ name, email, password });
  res.status(201).json({ success: true, data: authResponse(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError("Invalid email or password", 401);
  }
  if (!user.isActive) throw new AppError("This account has been deactivated", 403);

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });
  user.password = undefined;

  res.json({ success: true, data: authResponse(user) });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ["name", "phone", "department", "avatarUrl"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) req.user[key] = req.body[key];
  }
  await req.user.save();
  res.json({ success: true, data: { user: req.user } });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 8) {
    throw new AppError("New password must be at least 8 characters", 422);
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError("Current password is incorrect", 401);
  }
  user.password = newPassword;
  await user.save();
  res.json({ success: true, data: { message: "Password updated" } });
});

export default { register, login, me, updateProfile, changePassword };
