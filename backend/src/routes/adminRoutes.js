import { Router } from "express";
import * as admin from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { reviewClaimRules } from "../validators/claimValidators.js";

const router = Router();

router.use(protect, authorize("admin"));

router.get("/stats", admin.getStats);
router.get("/users", admin.listUsers);
router.patch("/users/:id", admin.updateUser);
router.get("/reports", admin.listReports);
router.get("/claims", admin.listClaims);
router.patch("/claims/:id", reviewClaimRules, validate, admin.reviewClaim);

export default router;
