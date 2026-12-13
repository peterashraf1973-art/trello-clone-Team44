import { Router } from "express";
import { requireAuth, requireVerified } from "../middleware/auth.js";
import {
  getCards, createCard, updateCard, deleteCard, moveCard,
} from "../controllers/cardController.js";

const router = Router();
router.use(requireAuth, requireVerified);

router.get("/", getCards);
router.post("/", createCard);
router.put("/:id", updateCard);
router.delete("/:id", deleteCard);
router.put("/:id/move", moveCard);

export default router;