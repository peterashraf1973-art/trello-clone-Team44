import Notification from "../models/Notification.js";

export async function notify(recipients, { type, text, workspace }) {
  const ids = [...new Set([recipients].flat().map(String))];
  await Notification.insertMany(ids.map((recipient) => ({ recipient, type, text, workspace })));
}