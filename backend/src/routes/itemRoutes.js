import { Router } from "express";
import * as items from "../controllers/itemController.js";
import { protect, optionalAuth } from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { uploadImages } from "../middleware/upload.js";
import { createItemRules, listItemRules } from "../validators/itemValidators.js";
import { aiLimiter } from "../middleware/rateLimit.js";

/**
 * Lost and found share the same controller logic, parameterised by type.
 */
function buildTypeRouter(type) {
  const router = Router();

  router.get("/", listItemRules, validate, items.listItems(type));
  router.post(
    "/",
    protect,
    uploadImages.array("images", 5),
    createItemRules(type),
    validate,
    items.createItem(type)
  );

  return router;
}

const router = Router();
router.use("/lost", buildTypeRouter("lost"));
router.use("/found", buildTypeRouter("found"));

// Collection-level helpers (authenticated)
router.get("/mine", protect, items.myItems);
router.get("/:id/matches", protect, aiLimiter, items.getItemMatches);
router.get("/:id", optionalAuth, items.getItem);
router.patch("/:id", protect, uploadImages.array("images", 5), items.updateItem);
router.delete("/:id", protect, items.deleteItem);

export default router;
