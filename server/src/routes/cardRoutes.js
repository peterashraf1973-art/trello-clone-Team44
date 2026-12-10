import { Router } from "express";
import {
  getCards, createCard, updateCard, deleteCard, moveCard,
} from "../controllers/cardController.js";

const router = Router();
router.get("/", getCards);
router.post("/", createCard);
router.put("/:id", updateCard);
router.delete("/:id", deleteCard);
router.put("/:id/move", moveCard);

export default router;