import { Router } from "express";
import authRoutes from "./authRoutes.js";
import itemRoutes from "./itemRoutes.js";
import matchRoutes from "./matchRoutes.js";
import claimRoutes from "./claimRoutes.js";
import notificationRoutes from "./notificationRoutes.js";
import adminRoutes from "./adminRoutes.js";
import healthRoutes from "./healthRoutes.js";
import statsRoutes from "./statsRoutes.js";
import { CATEGORY_LIST } from "../validators/itemValidators.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/stats", statsRoutes);
router.use("/auth", authRoutes);
router.use("/items", itemRoutes);
router.use("/matches", matchRoutes);
router.use("/claims", claimRoutes);
router.use("/notifications", notificationRoutes);
router.use("/admin", adminRoutes);

// Reference data used by the frontend filters.
router.get("/meta/categories", (_req, res) =>
  res.json({ success: true, data: { categories: CATEGORY_LIST } })
);

export default router;
