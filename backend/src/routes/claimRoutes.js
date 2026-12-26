import { Router } from "express";
import * as claims from "../controllers/claimController.js";
import { protect } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { createClaimRules } from "../validators/claimValidators.js";

const router = Router();

router.use(protect);

router.post("/", createClaimRules, validate, claims.createClaim);
router.get("/mine", claims.myClaims);
router.get("/on-my-items", claims.claimsOnMyItems);
router.get("/:id", claims.getClaim);

export default router;
