import { syncCanvas } from "../socket/rooms.js";
import mongoose from "mongoose";
import Board from "../models/Board.js";
import Card from "../models/Card.js";
import { findWorkspaceForMember } from "../middleware/workspaceAccess.js";

const isId = (v) => mongoose.isObjectIdOrHexString(v);
const notFound = (res, what = "Board") =>
  res.status(404).json({ message: `${what} not found` });
const forbidden = (res) =>
  res.status(403).json({ message: "Only admins and the owner can do this" });
const titleError = (res) =>
  res.status(400).json({ message: "Title must be 1 to 100 characters" });

function cleanTitle(value) {
  if (typeof value !== "string") return null;
  const title = value.trim();
  return title.length >= 1 && title.length <= 100 ? title : null;
}

async function loadBoard(req, res) {
  if (!isId(req.params.id)) return notFound(res), null;
  const board = await Board.findById(req.params.id);
  if (!board) return notFound(res), null;
  const workspace = await findWorkspaceForMember(board.workspace, req.user._id);
  if (!workspace) return notFound(res), null;
  return { board, workspace };
}

export const createBoard = async (req, res, next) => {
  try {
    const title = cleanTitle(req.body?.title);
    if (!title) return titleError(res);

    const workspace = await findWorkspaceForMember(req.body?.workspace, req.user._id);
    if (!workspace) return notFound(res, "Workspace");
    if (!workspace.isAdmin(req.user._id)) return forbidden(res);

    const last = await Board.findOne({ workspace: workspace._id }).sort("-position");
    const board = await Board.create({
      title,
      workspace: workspace._id,
      position: last ? last.position + 1000 : 1000,
      creator: req.user._id,
    });
    syncCanvas(req, workspace._id);
    res.status(201).json(board);
  } catch (err) {
    next(err);
  }
};

export const renameBoard = async (req, res, next) => {
  try {
    const found = await loadBoard(req, res);
    if (!found) return;
    if (!found.workspace.isAdmin(req.user._id)) return forbidden(res);

    const title = cleanTitle(req.body?.title);
    if (!title) return titleError(res);

    found.board.title = title;
    await found.board.save();
    syncCanvas(req, found.workspace._id);
    res.json(found.board);
  } catch (err) {
    next(err);
  }
};

export const reorderBoard = async (req, res, next) => {
  try {
    const found = await loadBoard(req, res);
    if (!found) return;
    if (!found.workspace.isAdmin(req.user._id)) return forbidden(res);

    const { position } = req.body || {};
    if (typeof position !== "number" || !Number.isFinite(position)) {
      return res.status(400).json({ message: "Position must be a number" });
    }
    found.board.position = position;
    await found.board.save();
    syncCanvas(req, found.workspace._id);
    res.json(found.board);
  } catch (err) {
    next(err);
  }
};

export const deleteBoard = async (req, res, next) => {
  try {
    const found = await loadBoard(req, res);
    if (!found) return;
    const { board, workspace } = found;
    if (!workspace.isAdmin(req.user._id)) return forbidden(res);

    const moveTo = req.query.moveTo;
    if (moveTo !== undefined) {
      if (!isId(moveTo) || board._id.equals(moveTo)) return notFound(res);
      const target = await Board.findById(moveTo);
      if (!target || !target.workspace.equals(board.workspace)) return notFound(res);

      const last = await Card.findOne({ board: target._id }).sort("-position");
      let position = last ? last.position : 0;
      const moving = await Card.find({ board: board._id }).sort("position");
      if (moving.length > 0) {
        await Card.bulkWrite(
          moving.map((card) => ({
            updateOne: {
              filter: { _id: card._id },
              update: { $set: { board: target._id, position: (position += 1000) } },
            },
          }))
        );
      }
    } else {
      await Card.deleteMany({ board: board._id });
    }

    await board.deleteOne();
    syncCanvas(req, workspace._id);
    res.json({ message: "Board deleted" });
  } catch (err) {
    next(err);
  }
};