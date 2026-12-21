import { syncCanvas } from "../socket/rooms.js";
import mongoose from "mongoose";
import Board from "../models/Board.js";
import Card from "../models/Card.js";
import { notify } from "../utils/notify.js";

const isId = (v) => mongoose.isObjectIdOrHexString(v);

// The workspace's cards grouped by board, with who holds each one (for the picker). Admins only.
export async function listAssignable(req, res) {
  const boards = await Board.find({ workspace: req.workspace._id }).sort("position").select("title");
  const cards = await Card.find({ workspace: req.workspace._id })
    .sort("position")
    .select("title board assignees");

  res.json(
    boards.map((b) => ({
      id: b._id,
      title: b.title,
      cards: cards
        .filter((c) => c.board.equals(b._id))
        .map((c) => ({ id: c._id, title: c.title, assignees: c.assignees })),
    }))
  );
}

// Sets the full list of cards one member holds. Body: { cardIds: [...] }.
// Ticked cards are assigned, the member's other cards are unassigned.
export async function setMemberCards(req, res) {
  const { workspace } = req;
  const { userId } = req.params;
  if (!isId(userId) || !workspace.isMember(userId)) {
    return res.status(404).json({ message: "Member not found" });
  }

  const ids = req.body?.cardIds;
  if (!Array.isArray(ids) || ids.length > 1000 || !ids.every(isId)) {
    return res.status(400).json({ message: "cardIds must be a list of card ids" });
  }
  const wanted = [...new Set(ids.map(String))];

  // Only cards of THIS workspace count.
  const valid = await Card.find({ _id: { $in: wanted }, workspace: workspace._id }).select("_id");
  if (valid.length !== wanted.length) {
    return res.status(404).json({ message: "Card not found" });
  }

  const held = await Card.find({ workspace: workspace._id, assignees: userId }).select("title");
  const heldIds = new Set(held.map((c) => String(c._id)));
  const added = wanted.filter((id) => !heldIds.has(id));
  const removed = held.filter((c) => !wanted.includes(String(c._id)));

  if (added.length) {
    await Card.updateMany({ _id: { $in: added } }, { $addToSet: { assignees: userId } });
  }
  if (removed.length) {
    await Card.updateMany(
      { _id: { $in: removed.map((c) => c._id) } },
      { $pull: { assignees: userId } }
    );
  }

  if (added.length || removed.length) syncCanvas(req, workspace._id);

  // One notice per card assigned or unassigned (not when you change your own cards).
  if (String(req.user._id) !== String(userId)) {
    const addedCards = await Card.find({ _id: { $in: added } }).select("title");
    for (const c of addedCards) {
      await notify(userId, {
        type: "card_assigned",
        text: `You were assigned to "${c.title}" in ${workspace.name}`,
        workspace: workspace._id,
      });
    }
    for (const c of removed) {
      await notify(userId, {
        type: "card_unassigned",
        text: `You were unassigned from "${c.title}" in ${workspace.name}`,
        workspace: workspace._id,
      });
    }
  }

  res.json({ assigned: wanted.length, added: added.length, removed: removed.length });
}