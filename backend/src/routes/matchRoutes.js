import { Router } from "express";
import * as matches from "../controllers/matchController.js";
import { protect } from "../middleware/auth.js";
import { aiLimiter } from "../middleware/rateLimit.js";

const router = Router();

router.use(protect);

router.get("/", matches.myMatches);
router.post("/item/:itemId/rematch", aiLimiter, matches.rematchItem);
router.get("/:id", matches.getMatch);
router.patch("/:id", matches.updateMatchStatus);

export default router;
