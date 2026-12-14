import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireVerified } from "../middleware/requireVerified.js";
import { listNotifications, markRead } from "../controllers/notificationController.js";

const router = Router();
router.use(requireAuth, requireVerified);

router.get("/", listNotifications);
router.patch("/:id/read", markRead);

export default router;