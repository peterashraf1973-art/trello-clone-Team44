import mongoose from "mongoose";
import Card from "../models/Card.js";
import Board from "../models/Board.js";
import Workspace from "../models/Workspace.js";

const isId = (v) => mongoose.isObjectIdOrHexString(v);
const notFound = (res, what = "Card") =>
  res.status(404).json({ message: `${what} not found` });
const forbidden = (res) =>
  res.status(403).json({ message: "Only admins and the owner can do this" });

// Returns the workspace only if the user is a member, otherwise null.
async function memberWorkspace(userId, workspaceId) {
  const ws = await Workspace.findById(workspaceId);
  return ws && ws.isMember(userId) ? ws : null;
}

// Loads a card + its workspace for the current user, or answers 404 itself.
async function loadCard(req, res) {
  if (!isId(req.params.id)) return notFound(res), null;
  const card = await Card.findById(req.params.id);
  if (!card) return notFound(res), null;
  const ws = await memberWorkspace(req.user._id, card.workspace);
  if (!ws) return notFound(res), null;
  return { card, ws };
}

// Returns an error message, or null if the date is fine (DUE-1).
function checkDueDate(v) {
  if (v === null) return null;
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(new Date(v))) {
    return "Due date must be a valid date (YYYY-MM-DD) or null";
  }
  return null;
}

export const getCards = async (req, res, next) => {
  try {
    const boardId = req.query.board;
    if (!isId(boardId)) return notFound(res, "Board");
    const board = await Board.findById(boardId);
    if (!board) return notFound(res, "Board");
    if (!(await memberWorkspace(req.user._id, board.workspace))) {
      return notFound(res, "Board");
    }
    res.json(await Card.find({ board: board._id }).sort("position"));
  } catch (err) {
    next(err);
  }
};

export const createCard = async (req, res, next) => {
  try {
    const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
    if (title.length < 1 || title.length > 200) {
      return res.status(400).json({ message: "Title must be 1 to 200 characters" });
    }
    if (!isId(req.body?.board)) return notFound(res, "Board");
    const board = await Board.findById(req.body.board);
    if (!board) return notFound(res, "Board");
    const ws = await memberWorkspace(req.user._id, board.workspace);
    if (!ws) return notFound(res, "Board");
    if (!ws.isAdmin(req.user._id)) return forbidden(res);

    const last = await Card.findOne({ board: board._id }).sort("-position");
    const position = last ? last.position + 1000 : 1000;

    const card = await Card.create({
      title,
      board: board._id,
      workspace: ws._id,
      creator: req.user._id,
      position,
    });
    res.status(201).json(card);
  } catch (err) {
    next(err);
  }
};

export const updateCard = async (req, res, next) => {
  try {
    const found = await loadCard(req, res);
    if (!found) return;
    const { card, ws } = found;
    if (!ws.isAdmin(req.user._id)) return forbidden(res);

    const { title, description, dueDate } = req.body || {};

    if (title !== undefined) {
      const t = typeof title === "string" ? title.trim() : "";
      if (t.length < 1 || t.length > 200) {
        return res.status(400).json({ message: "Title must be 1 to 200 characters" });
      }
      card.title = t;
    }
    if (description !== undefined) {
      if (typeof description !== "string" || description.length > 5000) {
        return res.status(400).json({ message: "Description must be at most 5000 characters" });
      }
      card.description = description;
    }
    if (dueDate !== undefined) {
      const msg = checkDueDate(dueDate);
      if (msg) return res.status(400).json({ message: msg });
      card.dueDate = dueDate;
    }
    // labels and assignees are added later, with their own checks (phase 5 and 6)

    await card.save();
    res.json(card);
  } catch (err) {
    next(err);
  }
};

export const deleteCard = async (req, res, next) => {
  try {
    const found = await loadCard(req, res);
    if (!found) return;
    if (!found.ws.isAdmin(req.user._id)) return forbidden(res);
    await found.card.deleteOne();
    // TODO when the Comment model exists: delete this card's comments here (CRD-5)
    res.json({ message: "Card deleted" });
  } catch (err) {
    next(err);
  }
};

export const moveCard = async (req, res, next) => {
  try {
    const found = await loadCard(req, res);
    if (!found) return;
    const { card, ws } = found;
    if (!ws.isAdmin(req.user._id)) return forbidden(res);

    const { board: targetId, position } = req.body || {};
    if (typeof position !== "number" || !Number.isFinite(position)) {
      return res.status(400).json({ message: "Position must be a number" });
    }
    if (!isId(targetId)) return notFound(res, "Board");
    const target = await Board.findById(targetId);
    // the target must be in the SAME workspace (CRD-3, API-3)
    if (!target || !target.workspace.equals(card.workspace)) {
      return notFound(res, "Board");
    }

    card.board = target._id;
    card.position = position;
    await card.save();
    res.json(card);
  } catch (err) {
    next(err);
  }
};