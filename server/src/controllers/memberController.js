import {addToRoom, removeFromRoom, syncWorkspace, userRoom,} from "../socket/rooms.js";import mongoose from "mongoose";
import Card from "../models/Card.js";
import Invite from "../models/Invite.js";
import Workspace from "../models/Workspace.js";
import { User } from "../models/user.js";
import { notify } from "../utils/notify.js";

const fail = (res, status, message) => res.status(status).json({ message });

const nameOf = (user) => user?.profile?.publicName || user?.name || "Unknown";

const addMember = (workspaceId, userId) =>
  Workspace.updateOne(
    { _id: workspaceId, "members.user": { $ne: userId } },
    { $push: { members: { user: userId } } }
  );

export async function requestInvite(req, res) {
  const { workspace, user } = req;
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!email) return fail(res, 400, "Enter an email address");

  const friend = await User.findOne({ email, isVerified: true });
  if (!friend) return fail(res, 400, "No verified account with that email");
  if (workspace.isMember(friend._id)) return fail(res, 409, "That person is already a member");

  const waiting = { workspace: workspace._id, invitedUser: friend._id, status: "awaiting" };
  if (await Invite.exists(waiting)) {
    return fail(res, 409, "A request for that person is already waiting");
  }

  const isAdmin = workspace.isAdmin(user._id);
  try {
    await Invite.create({
      ...waiting,
      requester: user._id,
      ...(isAdmin && { status: "approved", decidedBy: user._id }),
    });
  } catch (err) {
    if (err.code === 11000) return fail(res, 409, "A request for that person is already waiting");
    throw err;
  }
  if (isAdmin) {
   const added = await addMember(workspace._id, friend._id);

if (added.modifiedCount) {
  addToRoom(req, workspace._id, friend._id);
}
  } else {
    syncWorkspace(
  req,
  workspace._id,
  [workspace.owner, ...workspace.admins].map(userRoom)
);
    await notify([workspace.owner, ...workspace.admins], {
      type: "invite_request",
      text: `${nameOf(user)} asked to add ${nameOf(friend)} to ${workspace.name}`,
      workspace: workspace._id,
    });
  }

  res.status(201).json({ added: isAdmin, message: isAdmin ? "Added" : "Sent to the admins for approval" });
}

export async function listInvites(req, res) {
  const invites = await Invite.find({ workspace: req.workspace._id, status: "awaiting" })
    .sort({ createdAt: 1 })
    .populate("invitedUser requester", "name profile.publicName");
  res.json(
    invites.map((i) => ({ id: i._id, name: nameOf(i.invitedUser), requester: nameOf(i.requester) }))
  );
}

const decide = (status) => async (req, res) => {
  const { inviteId } = req.params;
  const invite =
    mongoose.isObjectIdOrHexString(inviteId) &&
    (await Invite.findOneAndUpdate(
      { _id: inviteId, workspace: req.workspace._id, status: "awaiting" },
      { status, decidedBy: req.user._id }
    ));
  if (!invite) return fail(res, 404, "This request is no longer waiting");

  if (status === "approved") {
   const added = await addMember(
  req.workspace._id,
  invite.invitedUser
);

if (added.modifiedCount) {
  addToRoom(req, req.workspace._id, invite.invitedUser);
}else {
  syncWorkspace(req, req.workspace._id);
}
    const friend = await User.findById(invite.invitedUser);
    await notify(invite.requester, {
      type: "invite_joined",
      text: `${nameOf(friend)} joined ${req.workspace.name}`,
      workspace: req.workspace._id,
    });
  }
  if (status === "rejected") {
  syncWorkspace(
    req,
    req.workspace._id,
    [
      req.workspace.owner,
      ...req.workspace.admins,
    ].map(userRoom)
  );
}
  res.json({ status });
};

export const approveInvite = decide("approved");
export const rejectInvite = decide("rejected");

function findTarget(req) {
  const { userId } = req.params;
  return mongoose.isObjectIdOrHexString(userId) ? req.workspace.findMember(userId)?.user : null;
}

export async function setRole(req, res) {
  const target = findTarget(req);
  if (!target) return fail(res, 404, "Member not found");
  if (req.workspace.owner.equals(target)) return fail(res, 403, "The owner's role can't be changed");

  const role = req.body?.role;
  if (!["admin", "member"].includes(role)) return fail(res, 400, "Role must be 'admin' or 'member'");

  const changed = req.workspace.isAdmin(target) !== (role === "admin");
  const change = role === "admin" ? "$addToSet" : "$pull";
  await Workspace.updateOne({ _id: req.workspace._id }, { [change]: { admins: target } });
  if (changed) {
  syncWorkspace(req, req.workspace._id);
}
  if (changed) {
    await notify(target, {
      type: role === "admin" ? "promoted" : "demoted",
      text:
        role === "admin"
          ? `You are now an admin of ${req.workspace.name}`
          : `You are no longer an admin of ${req.workspace.name}`,
      workspace: req.workspace._id,
    });
  }
  res.json({ role });
}

export async function removeMember(req, res) {
  const { workspace, user } = req;
  const target = findTarget(req);
  if (!target) return fail(res, 404, "Member not found");
  if (workspace.owner.equals(target)) return fail(res, 403, "The owner can't be removed");
  if (target.equals(user._id)) return fail(res, 400, "Use Leave to remove yourself");
  if (workspace.isAdmin(target) && !workspace.owner.equals(user._id)) {
    return fail(res, 403, "Only the owner can remove an admin");
  }

  await Workspace.updateOne(
    { _id: workspace._id },
    { $pull: { members: { user: target }, admins: target } }
  );
  removeFromRoom(req, workspace._id, target);
  await Card.updateMany({ workspace: workspace._id }, { $pull: { assignees: target } });
  await notify(target, {
    type: "removed",
    text: `You were removed from ${workspace.name}`,
    workspace: workspace._id,
  });
  res.json({ message: "Member removed" });
}