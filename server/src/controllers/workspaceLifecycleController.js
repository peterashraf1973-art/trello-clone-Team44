import { removeFromRoom, clearRoom } from "../socket/rooms.js";
import mongoose from "mongoose";
import Board from "../models/Board.js";
import Card from "../models/Card.js";
import Invite from "../models/Invite.js";
import Notification from "../models/Notification.js";
import Workspace from "../models/Workspace.js";
import { User } from "../models/user.js";
import { notify, syncNotifications } from "../utils/notify.js";

const fail = (res, status, message) => res.status(status).json({ message });

export async function leaveWorkspace(req, res) {
  const { workspace, user } = req;
  const isOwner = workspace.owner.equals(user._id);

  if (workspace.members.length === 1) {
    return fail(res, 400, "You are the only member. Delete the workspace instead.");
  }

  const update = { $pull: { members: { user: user._id }, admins: user._id } };

  if (isOwner) {
    if (workspace.admins.length === 0) {
      return fail(res, 409, "Make a member an admin first, then leave.");
    }
    const { successorId } = req.body || {};
    if (!mongoose.isObjectIdOrHexString(successorId)) {
      return fail(res, 400, "Choose which admin becomes the new owner");
    }
    if (!workspace.admins.some((id) => id.equals(successorId)) || !workspace.isMember(successorId)) {
      return fail(res, 400, "The new owner must be an admin of this workspace");
    }
    update.$set = { owner: successorId };
    update.$pull.admins = { $in: [user._id, successorId] };
  }

  await Workspace.updateOne({ _id: workspace._id }, update);
  removeFromRoom(req, workspace._id, user._id);
  await Card.updateMany({ workspace: workspace._id }, { $pull: { assignees: user._id } });
  res.json({ message: "You left the workspace" });
}

export async function getDeleteInfo(req, res) {
  const filter = { workspace: req.workspace._id };
  const [boards, cards] = await Promise.all([Board.countDocuments(filter), Card.countDocuments(filter)]);
  res.json({ boards, cards });
}

export async function deleteWorkspace(req, res) {
  const { workspace } = req;
  const password = req.body?.password;
  if (typeof password !== "string" || !password) return fail(res, 400, "Enter your password");

  const owner = await User.findById(req.user._id).select("+passwordHash");
  if (!owner.passwordHash) return fail(res, 400, "Set a password in your profile before deleting a workspace");
  if (!(await owner.verifyPassword(password))) return fail(res, 400, "Wrong password");

  const filter = { workspace: workspace._id };
  const recipients = await Notification.distinct("recipient", filter);
  await Promise.all(
    ["Label", "Comment"].map((name) => mongoose.models[name]?.deleteMany(filter))
  );
  await Promise.all([
    Card.deleteMany(filter),
    Board.deleteMany(filter),
    Invite.deleteMany(filter),
    Notification.deleteMany(filter),
  ]);
  await Workspace.deleteOne({ _id: workspace._id });
  clearRoom(req, workspace._id);
  syncNotifications(recipients);

  const others = workspace.members.map((m) => m.user).filter((id) => !id.equals(req.user._id));
  if (others.length > 0) {
    await notify(others, { type: "workspace_deleted", text: `${workspace.name} was deleted by its owner` });
  }
  res.json({ message: "Workspace deleted" });
}