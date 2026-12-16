import { Router } from "express";
import { requireAuth, requireVerified } from "../middleware/auth.js";
import {
  getCards, getCard, createCard, updateCard, deleteCard, moveCard, markDone, undoDone,
} from "../controllers/cardController.js";

const router = Router();
router.use(requireAuth, requireVerified);

router.get("/", getCards);
router.post("/", createCard);
router.put("/:id", updateCard);
router.delete("/:id", deleteCard);
router.put("/:id/move", moveCard);
router.get("/:id", getCard);
router.post("/:id/done", markDone);
router.delete("/:id/done", undoDone);

export default router;