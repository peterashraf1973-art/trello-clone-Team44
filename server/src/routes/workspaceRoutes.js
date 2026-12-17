import { Router } from "express";
import { requireAuth, requireVerified } from "../middleware/auth.js";
import { loadWorkspace, requireAdmin, requireOwner } from "../middleware/workspaceAccess.js";
import {
  createWorkspace,
  listWorkspaces,
  getWorkspace,
  renameWorkspace,
  setViewSetting,
  summarizeWorkspace,
} from "../controllers/workspaceController.js";

import {
  requestInvite,
  listInvites,
  approveInvite,
  rejectInvite,
  setRole,
  removeMember,
} from "../controllers/memberController.js";

import { listAssignable, setMemberCards } from "../controllers/assignmentController.js";

import {
  leaveWorkspace,
  getDeleteInfo,
  deleteWorkspace,
} from "../controllers/workspaceLifecycleController.js";

const router = Router();
router.use(requireAuth, requireVerified);

router.get("/", listWorkspaces);
router.post("/", createWorkspace);
router.get("/:workspaceId", loadWorkspace, getWorkspace);
router.patch("/:workspaceId", loadWorkspace, requireAdmin, renameWorkspace);
router.patch("/:workspaceId/view", loadWorkspace, setViewSetting);
router.get("/:workspaceId/assignable-cards", loadWorkspace, requireAdmin, listAssignable);
router.put("/:workspaceId/members/:userId/cards", loadWorkspace, requireAdmin, setMemberCards);
router.post("/:workspaceId/summarize", loadWorkspace, summarizeWorkspace);

router.post("/:workspaceId/invites", loadWorkspace, requestInvite);
router.get("/:workspaceId/invites", loadWorkspace, requireAdmin, listInvites);
router.post("/:workspaceId/invites/:inviteId/approve", loadWorkspace, requireAdmin, approveInvite);
router.post("/:workspaceId/invites/:inviteId/reject", loadWorkspace, requireAdmin, rejectInvite);
router.patch("/:workspaceId/members/:userId", loadWorkspace, requireOwner, setRole);
router.delete("/:workspaceId/members/:userId", loadWorkspace, requireAdmin, removeMember);

router.post("/:workspaceId/leave", loadWorkspace, leaveWorkspace);
router.get("/:workspaceId/delete-info", loadWorkspace, requireOwner, getDeleteInfo);
router.delete("/:workspaceId", loadWorkspace, requireOwner, deleteWorkspace);

export default router;