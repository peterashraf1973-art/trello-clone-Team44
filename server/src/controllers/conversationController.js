import { userRoom } from "../socket/rooms.js";
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Workspace from "../models/Workspace.js";
import { User } from "../models/user.js";

function syncChat(req, conversation, users, action) {
  req.app.get("io").to(users.map(userRoom)).emit("chat:sync", {
    id: String(conversation._id),
    action,
  });
}

const LIMIT_PER_MINUTE = 20;
const sentAt = new Map();

const fail = (res, status, message) => res.status(status).json({ message });
const nameOf = (user) => user?.profile?.publicName || user?.name || "Unknown";
const NAME_FIELDS = "name profile.publicName";

const sharesWorkspace = (a, b) => Workspace.exists({ "members.user": { $all: [a, b] } });

const forMe = (userId) => ({ arrayFilters: [{ "s.user": userId }] });

function tooFast(userId) {
  const now = Date.now();
  const recent = (sentAt.get(String(userId)) || []).filter((t) => now - t < 60000);
  if (recent.length >= LIMIT_PER_MINUTE) {
    sentAt.set(String(userId), recent);
    return true;
  }
  sentAt.set(String(userId), [...recent, now]);
  return false;
}

async function findMine(id, userId) {
  if (!mongoose.isObjectIdOrHexString(id)) return null;
  return Conversation.findOne({ _id: id, participants: userId }).populate("participants", NAME_FIELDS);
}

const otherOf = (conversation, userId) => conversation.participants.find((p) => !p._id.equals(userId));
const clearedAtOf = (conversation, userId) =>
  conversation.hidden.find((s) => s.user.equals(userId))?.clearedAt || new Date(0);

export async function openConversation(req, res) {
  const me = req.user._id;
  const { userId } = req.body || {};
  if (!mongoose.isObjectIdOrHexString(userId) || String(userId) === String(me)) {
    return fail(res, 404, "Person not found");
  }
  const other = await User.findOne({ _id: userId, isVerified: true });
  if (!other || !(await sharesWorkspace(me, other._id))) return fail(res, 404, "Person not found");

  const pairKey = [String(me), String(other._id)].sort().join("-");
  const create = () =>
    Conversation.findOneAndUpdate(
      { pairKey },
      {
        $setOnInsert: {
          participants: [me, other._id],
          hidden: [{ user: me }, { user: other._id }],
        },
      },
      { upsert: true, returnDocument: "after" }
    );
  let conversation;
  try {
    conversation = await create();
  } catch (err) {
    if (err.code !== 11000) throw err;
    conversation = await create();
  }
  res.json({ id: conversation._id });
}

export async function listConversations(req, res) {
  const me = req.user._id;
  const conversations = await Conversation.find({
    participants: me,
    lastMessageAt: { $ne: null },
    hidden: { $not: { $elemMatch: { user: me, hidden: true } } },
  })
    .sort({ lastMessageAt: -1 })
    .populate("participants", NAME_FIELDS);

  const items = await Promise.all(
    conversations.map(async (c) => {
      const other = otherOf(c, me);
      const after = { $gt: clearedAtOf(c, me) };
      const [last, unread] = await Promise.all([
        Message.findOne({ conversation: c._id, createdAt: after }).sort({ createdAt: -1 }),
        Message.countDocuments({ conversation: c._id, sender: other._id, read: false, createdAt: after }),
      ]);
      return {
        id: c._id,
        user: { id: other._id, name: nameOf(other) },
        lastText: last?.text || "",
        lastAt: last?.createdAt || c.lastMessageAt,
        unread,
      };
    })
  );
  res.json({ items, unread: items.reduce((sum, i) => sum + i.unread, 0) });
}

export async function getConversation(req, res) {
  const me = req.user._id;
  const conversation = await findMine(req.params.id, me);
  if (!conversation) return fail(res, 404, "Conversation not found");

  const other = otherOf(conversation, me);
  const messages = await Message.find({
    conversation: conversation._id,
    createdAt: { $gt: clearedAtOf(conversation, me) },
  }).sort({ createdAt: 1 });
  // Only acknowledge incoming messages in this response, even during concurrent sends.
  const unread = messages.filter(m => !m.read && m.sender.equals(other._id));
  if (unread.length) {
    const result = await Message.updateMany(
      { _id: { $in: unread.map(m => m._id) }, read: false },
      { $set: { read: true } }
    );
    if (result.modifiedCount) syncChat(req, conversation, [me, other._id], "read");
  }

  res.json({
    id: conversation._id,
    user: { id: other._id, name: nameOf(other) },
    canSend: Boolean(await sharesWorkspace(me, other._id)),
    messages: messages.map((m) => ({
      id: m._id,
      mine: m.sender.equals(me),
      name: m.sender.equals(me) ? nameOf(req.user) : nameOf(other),
      text: m.text,
      read: m.read,
      createdAt: m.createdAt,
    })),
  });
}

export async function sendMessage(req, res) {
  const me = req.user._id;
  const conversation = await findMine(req.params.id, me);
  if (!conversation) return fail(res, 404, "Conversation not found");

  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (text.length < 1 || text.length > 2000) return fail(res, 400, "Message must be 1 to 2000 characters");

  const other = otherOf(conversation, me);
  if (!(await sharesWorkspace(me, other._id))) {
    return fail(res, 403, "You no longer share a workspace with this person");
  }
  if (tooFast(me)) return fail(res, 429, "You're sending messages too fast. Wait a moment.");

  const message = await Message.create({ conversation: conversation._id, sender: me, text });
  await Conversation.updateOne(
    { _id: conversation._id },
    { lastMessageAt: message.createdAt, $set: { "hidden.$[].hidden": false } }
  );
  syncChat(req, conversation, [me, other._id], "message");
  res.status(201).json({
    id: message._id,
    mine: true,
    name: nameOf(req.user),
    text: message.text,
    createdAt: message.createdAt,
  });
}

export async function deleteConversation(req, res) {
  const me = req.user._id;
  const conversation = await findMine(req.params.id, me);
  if (!conversation) return fail(res, 404, "Conversation not found");

  await Conversation.updateOne(
    { _id: conversation._id },
    { $set: { "hidden.$[s].hidden": true, "hidden.$[s].clearedAt": new Date() } },
    forMe(me)
  );
  syncChat(req, conversation, [me], "deleted");
  res.json({ message: "Conversation deleted" });
}