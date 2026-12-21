import { userRoom } from "../socket/rooms.js";
import Notification from "../models/Notification.js";

let io;

export function bindNotifications(server) {
  io = server;
}

export function syncNotifications(ids) {
  if (ids.length) io?.to(ids.map(userRoom)).emit("notifications:sync");
}
export async function notify(recipients, { type, text, workspace }) {
  const ids = [...new Set([recipients].flat().map(String))];
  await Notification.insertMany(ids.map((recipient) => ({ recipient, type, text, workspace })));
  syncNotifications(ids);
}