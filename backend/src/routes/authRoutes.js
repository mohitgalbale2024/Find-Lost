import { Router } from "express";
import * as auth from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimit.js";
import {
  registerRules,
  loginRules,
  updateProfileRules,
  changePasswordRules,
} from "../validators/authValidators.js";

const router = Router();

router.post("/register", authLimiter, registerRules, validate, auth.register);
router.post("/login", authLimiter, loginRules, validate, auth.login);

router.get("/me", protect, auth.me);
router.patch("/me", protect, updateProfileRules, validate, auth.updateProfile);
router.patch("/password", protect, changePasswordRules, validate, auth.changePassword);

export default router;
