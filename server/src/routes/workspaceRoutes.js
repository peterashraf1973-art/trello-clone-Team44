import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireVerified } from "../middleware/requireVerified.js";
import { loadWorkspace, requireAdmin } from "../middleware/workspaceAccess.js";
import {
  createWorkspace,
  listWorkspaces,
  getWorkspace,
  renameWorkspace,
  setViewSetting,
} from "../controllers/workspaceController.js";

const router = Router();
router.use(requireAuth, requireVerified);

router.get("/", listWorkspaces);
router.post("/", createWorkspace);
router.get("/:workspaceId", loadWorkspace, getWorkspace);
router.patch("/:workspaceId", loadWorkspace, requireAdmin, renameWorkspace);
router.patch("/:workspaceId/view", loadWorkspace, setViewSetting);

export default router;