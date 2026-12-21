import { syncCanvas } from "../socket/rooms.js";
import mongoose from "mongoose";
import Card from "../models/Card.js";
import Board from "../models/Board.js";
import Workspace from "../models/Workspace.js";
import { notify } from "../utils/notify.js";
import {
  ASSIGNEE_FIELDS, READY_LABEL, canOpenCard, cardForViewer,
} from "../utils/cardView.js";

const isId = (v) => mongoose.isObjectIdOrHexString(v);
const notFound = (res, what = "Card") =>
  res.status(404).json({ message: `${what} not found` });
const forbidden = (res) =>
  res.status(403).json({ message: "Only admins and the owner can do this" });
const notAssigned = (res) =>
  res.status(403).json({ message: "This card is not assigned to you" });

async function memberWorkspace(userId, workspaceId) {
  const ws = await Workspace.findById(workspaceId);
  return ws && ws.isMember(userId) ? ws : null;
}

async function loadCard(req, res) {
  if (!isId(req.params.id)) return notFound(res), null;
  const card = await Card.findById(req.params.id);
  if (!card) return notFound(res), null;
  const ws = await memberWorkspace(req.user._id, card.workspace);
  if (!ws) return notFound(res), null;
  return { card, ws };
}

// Fills in the people on a card and shapes it for this viewer.
async function show(card, ws, user) {
  await card.populate([
    { path: "assignees", select: ASSIGNEE_FIELDS },
    { path: "creator", select: ASSIGNEE_FIELDS },
  ]);
  return cardForViewer(card, ws, user._id);
}

function checkDueDate(v) {
  if (v === null) return null;
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(new Date(v))) {
    return "Due date must be a valid date (YYYY-MM-DD) or null";
  }
  return null;
}

export const getCards = async (req, res, next) => {
  try {
    const { board: boardId, workspace: workspaceId } = req.query;
    let filter;
    let ws;
    if (boardId !== undefined) {
      if (!isId(boardId)) return notFound(res, "Board");
      const board = await Board.findById(boardId);
      if (!board) return notFound(res, "Board");
      ws = await memberWorkspace(req.user._id, board.workspace);
      filter = { board: board._id };
    } else {
      if (!isId(workspaceId)) return notFound(res, "Workspace");
      ws = await memberWorkspace(req.user._id, workspaceId);
      filter = { workspace: workspaceId };
    }
    if (!ws) return notFound(res, boardId ? "Board" : "Workspace");

    // The member's saved view setting: "Only my cards" hides every other card.
    const mine = !ws.isAdmin(req.user._id) && ws.findMember(req.user._id).view === "assigned";
    if (mine) filter.assignees = req.user._id;

    const cards = await Card.find(filter)
      .sort("position")
      .populate("assignees", ASSIGNEE_FIELDS);
    res.json(cards.map((c) => cardForViewer(c, ws, req.user._id)));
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
    syncCanvas(req, ws._id);
    res.status(201).json(await show(card, ws, req.user));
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

    await card.save();
    syncCanvas(req, ws._id);
    res.json(await show(card, ws, req.user));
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
    // TODO when the Comment model exists: delete this card's comments here
    syncCanvas(req, found.ws._id);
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
    if (!target || !target.workspace.equals(card.workspace)) {
      return notFound(res, "Board");
    }

    card.board = target._id;
    card.position = position;
    await card.save();
    syncCanvas(req, ws._id);
    res.json(await show(card, ws, req.user));
  } catch (err) {
    next(err);
  }
};

// One card with everything on it. A member is refused for cards that are not theirs.
export const getCard = async (req, res, next) => {
  try {
    const found = await loadCard(req, res);
    if (!found) return;
    if (!canOpenCard(found.ws, found.card, req.user._id)) return notAssigned(res);
    res.json(await show(found.card, found.ws, req.user));
  } catch (err) {
    next(err);
  }
};

// "Mark as done": adds the label "Ready for review" once and records who and when.
export const markDone = async (req, res, next) => {
  try {
    const found = await loadCard(req, res);
    if (!found) return;
    const { card, ws } = found;
    if (!canOpenCard(ws, card, req.user._id)) return notAssigned(res);

    if (!card.readyForReview?.by) {
      card.readyForReview = { by: req.user._id, at: new Date() };
      if (!card.labels.some((l) => l.builtin || l.name === READY_LABEL.name)) {
        card.labels.push({ ...READY_LABEL });
      }
      await card.save();
      syncCanvas(req, ws._id);

      // Every admin and the owner get a notice.
      const who = req.user.profile?.publicName || req.user.name;
      await notify([ws.owner, ...ws.admins], {
        type: "card_done",
        text: `${who} marked "${card.title}" as done in ${ws.name}`,
        workspace: ws._id,
      });
    }
    res.json(await show(card, ws, req.user));
  } catch (err) {
    next(err);
  }
};

// Undo: the person who marked it, or an admin.
export const undoDone = async (req, res, next) => {
  try {
    const found = await loadCard(req, res);
    if (!found) return;
    const { card, ws } = found;
    if (!canOpenCard(ws, card, req.user._id)) return notAssigned(res);

    const marker = card.readyForReview?.by;
    if (marker) {
      if (!ws.isAdmin(req.user._id) && !marker.equals(req.user._id)) {
        return res.status(403).json({ message: "Only the person who marked it or an admin can undo this" });
      }
      card.readyForReview = undefined;
      card.labels = card.labels.filter((l) => !(l.builtin || l.name === READY_LABEL.name));
      await card.save();
      syncCanvas(req, ws._id);
    }
    res.json(await show(card, ws, req.user));
  } catch (err) {
    next(err);
  }
};