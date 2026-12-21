import { bindNotifications } from "../utils/notify.js";
import { Server } from "socket.io";
import { authenticateSocket } from "./authenticateSocket.js";
import { joinRooms } from "./rooms.js";

export function initSocket(httpServer, corsOptions) {
  const io = new Server(httpServer, {
    cors: corsOptions,
    serveClient: false,
  });
  io.use(authenticateSocket);
  bindNotifications(io);
  io.on("connection", disconnectOnExpiry);
  io.on("connection", joinRooms);
  return io;
}

function disconnectOnExpiry(socket) {
  // A 30-day login exceeds Node's maximum single timeout.
  let timer;
  function checkExpiry() {
    const remaining = socket.data.expiresAt - Date.now();
    if (remaining <= 0) return socket.disconnect(true);
    timer = setTimeout(checkExpiry, Math.min(remaining, 2_147_483_647));
  }
  socket.once("disconnect", () => clearTimeout(timer));
  checkExpiry();
}