import { Router } from "express";
import { requireAuth, requireVerified } from "../middleware/auth.js";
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