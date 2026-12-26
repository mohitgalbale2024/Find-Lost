import { body } from "express-validator";

export const registerRules = [
  body("name").trim().isLength({ min: 2, max: 120 }).withMessage("Name must be 2-120 characters"),
  body("email").trim().isEmail().withMessage("A valid email is required").normalizeEmail(),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/[A-Za-z]/)
    .withMessage("Password must contain a letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain a number"),
];

export const loginRules = [
  body("email").trim().isEmail().withMessage("A valid email is required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

export const updateProfileRules = [
  body("name").optional().trim().isLength({ min: 2, max: 120 }),
  body("phone").optional().trim().isLength({ max: 20 }),
  body("department").optional().trim().isLength({ max: 120 }),
  body("avatarUrl").optional().trim().isURL().withMessage("Avatar must be a valid URL"),
];

export const changePasswordRules = [
  body("currentPassword").notEmpty().withMessage("Current password is required"),
  body("newPassword")
    .isLength({ min: 8 })
    .withMessage("New password must be at least 8 characters")
    .matches(/[A-Za-z]/)
    .withMessage("New password must contain a letter")
    .matches(/[0-9]/)
    .withMessage("New password must contain a number"),
];
