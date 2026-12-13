import mongoose from "mongoose";
import Workspace from "../models/Workspace.js";


export async function findWorkspaceForMember(workspaceId, userId) 
{
  if (!mongoose.isObjectIdOrHexString(workspaceId)) return null;
  const workspace = await Workspace.findById(workspaceId);
  // If the workspace doesn't exist or the user is not a member, return null.
  return workspace?.isMember(userId) ? workspace : null; 
}

// For routes with :workspaceId. Use after requireAuth and requireVerified.
export async function loadWorkspace(req, res, next) {
  const workspace = await findWorkspaceForMember(req.params.workspaceId, req.user._id);
  if (!workspace) {
    return res.status(404).json({ message: "Workspace not found" });
  }
  req.workspace = workspace;
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.workspace.isAdmin(req.user._id)) {
    return res.status(403).json({ message: "Only admins can do this" });
  }
  next();
}

export function requireOwner(req, res, next) {
  if (!req.workspace.owner.equals(req.user._id)) {
    return res.status(403).json({ message: "Only the owner can do this" });
  }
  next();
}