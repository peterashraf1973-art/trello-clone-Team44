import { Router } from "express";
import { requireAuth, requireVerified } from "../middleware/auth.js";
import {
  openConversation,
  listConversations,
  getConversation,
  sendMessage,
  deleteConversation,
} from "../controllers/conversationController.js";

const router = Router();
router.use(requireAuth, requireVerified);

router.get("/", listConversations);
router.post("/", openConversation);
router.get("/:id", getConversation);
router.post("/:id/messages", sendMessage);
router.delete("/:id", deleteConversation);

export default router;