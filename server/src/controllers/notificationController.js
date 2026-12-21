import { syncNotifications } from "../utils/notify.js";
import mongoose from "mongoose";
import Notification from "../models/Notification.js";

export async function listNotifications(req, res) {
  const recipient = req.user._id;
  const [items, unread] = await Promise.all([
    Notification.find({ recipient }).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ recipient, read: false }),
  ]);
  res.json({ items, unread });
}

export async function markRead(req, res) {
  const { id } = req.params;
  const found =
    mongoose.isObjectIdOrHexString(id) &&
    (await Notification.findOneAndUpdate({ _id: id, recipient: req.user._id }, { read: true }));
  if (!found) return res.status(404).json({ message: "Notification not found" });
  if (!found.read) syncNotifications([req.user._id]);
  res.json({ read: true });
}