import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireVerified } from "../middleware/requireVerified.js";
import {
  createBoard,
  renameBoard,
  reorderBoard,
  deleteBoard,
} from "../controllers/boardController.js";

const router = Router();
router.use(requireAuth, requireVerified);

router.post("/", createBoard);
router.put("/:id", renameBoard);
router.put("/:id/position", reorderBoard);
router.delete("/:id", deleteBoard);

export default router;