import { Router } from "express";
import * as notifications from "../controllers/notificationController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.use(protect);

router.get("/", notifications.myNotifications);
router.patch("/read-all", notifications.markAllRead);
router.patch("/:id/read", notifications.markRead);
router.delete("/:id", notifications.deleteNotification);

export default router;
