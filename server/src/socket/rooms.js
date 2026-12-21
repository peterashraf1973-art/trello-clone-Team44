import Workspace from "../models/Workspace.js";

export const userRoom = id => `user:${id}`;
export const workspaceRoom = id => `workspace:${id}`;

// Invalidate in-flight membership reads when this server changes a room.
let revision = 0;

export async function joinRooms(socket) {
  const { userId } = socket.data;
  try {
    while (socket.connected) {
      const snapshot = revision;
      const ids = await Workspace.distinct("_id", { "members.user": userId });
      if (!socket.connected) return;
      if (snapshot !== revision) continue;
      await socket.join([userRoom(userId), ...ids.map(workspaceRoom)]);
      socket.emit("workspace:sync", {});
      return;
    }
  } catch (error) {
    console.error("Could not load workspace rooms", error.message);
    socket.disconnect(true);
  }
}

export function addToRoom(req, workspaceId, userId) {
  revision++;
  req.app.get("io").in(userRoom(userId)).socketsJoin(workspaceRoom(workspaceId));
  syncWorkspace(req, workspaceId);
}

export function removeFromRoom(req, workspaceId, userId) {
  revision++;
  req.app.get("io").in(userRoom(userId)).socketsLeave(workspaceRoom(workspaceId));
  req.app.get("io").to(userRoom(userId)).emit("workspace:sync", { id: String(workspaceId), removed: true });
  syncWorkspace(req, workspaceId);
}

export function clearRoom(req, workspaceId) {
  revision++;
  const room = workspaceRoom(workspaceId);
  req.app.get("io").to(room).emit("workspace:sync", { id: String(workspaceId), removed: true });
  req.app.get("io").in(room).socketsLeave(room);
}

// Only send an invalidation. REST applies the requesting user's permissions.
export function syncWorkspace(req, id, audience = workspaceRoom(id)) {
  req.app.get("io").to(audience).emit("workspace:sync", { id: String(id) });
}

// The client fetches the data allowed by its own role and saved view.
export function syncCanvas(req, workspaceId) {
  req.app.get("io").to(workspaceRoom(workspaceId)).emit("workspace:sync", {
    id: String(workspaceId),
    canvas: true,
  });
}