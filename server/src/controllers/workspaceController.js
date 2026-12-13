import Board from "../models/Board.js";
import Workspace, { VIEW_SETTINGS } from "../models/Workspace.js";

function roleOf(workspace, userId) {
  if (workspace.owner.equals(userId)) return "owner";
  return workspace.isAdmin(userId) ? "admin" : "member";
}

function cleanName(value) {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name.length >= 1 && name.length <= 100 ? name : null;
}

const NAME_ERROR = { message: "Workspace name must be 1 to 100 characters" };

export async function createWorkspace(req, res)
 {
  const name = cleanName(req.body?.name);
  if (!name) return res.status(400).json(NAME_ERROR);

  const workspace = await Workspace.create({
    name,
    owner: req.user._id,
    members: [{ user: req.user._id }],
  });
  res.status(201).json({ id: workspace._id, name: workspace.name, role: "owner" });
}

export async function listWorkspaces(req, res) {
  const workspaces = await Workspace.find({ "members.user": req.user._id }).sort({ createdAt: -1 });
  res.json(
    workspaces.map((w) => ({ id: w._id, name: w.name, role: roleOf(w, req.user._id) }))
  );
}

export async function getWorkspace(req, res) {
  const { workspace } = req;
  const role = roleOf(workspace, req.user._id);
  const view = role === "member" ? workspace.findMember(req.user._id).view : null;

  const boards = await Board.find({ workspace: workspace._id })
    .sort({ position: 1 })
    .select("title position");

  await workspace.populate("members.user", "name profile.publicName");
  const members = workspace.members
    .filter((m) => m.user)
    .map((m) => ({
      id: m.user._id,
      name: m.user.profile?.publicName || m.user.name,
      role: roleOf(workspace, m.user._id),
    }));

  res.json({ id: workspace._id, name: workspace.name, role, view, members, boards });
}

export async function renameWorkspace(req, res) {
  const name = cleanName(req.body?.name);
  if (!name) return res.status(400).json(NAME_ERROR);

  req.workspace.name = name;
  await req.workspace.save();
  res.json({ id: req.workspace._id, name });
}

export async function setViewSetting(req, res) {
  if (req.workspace.isAdmin(req.user._id)) {
    return res.status(403).json({ message: "Admins always see everything" });
  }
  const view = req.body?.view;
  if (!VIEW_SETTINGS.includes(view)) {
    return res.status(400).json({ message: "View must be 'all' or 'assigned'" });
  }

  req.workspace.findMember(req.user._id).view = view;
  await req.workspace.save();
  res.json({ view });
}