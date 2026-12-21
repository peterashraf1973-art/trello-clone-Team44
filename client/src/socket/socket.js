import { io } from "socket.io-client";
import api from "../api/axios";

export function createSocket(token) {
  const origin = new URL(api.defaults.baseURL, window.location.href).origin;
  return io(origin, {
    autoConnect: false,
    auth: { token },
  });
}
