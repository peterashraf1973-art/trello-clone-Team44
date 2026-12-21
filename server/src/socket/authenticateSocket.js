import jwt from "jsonwebtoken";
import { User } from "../models/user.js";

export async function authenticateSocket(socket, next) {
  const token = socket.handshake.auth?.token;
  const reject = () => next(new Error("Authentication failed"));
  if (typeof token !== "string" || !token) return reject();

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || !Number.isSafeInteger(payload.exp)) return reject();

    const user = await User.findById(payload.sub).select("_id isVerified tokenVersion").lean();
    if (!user?.isVerified || (payload.tv ?? 0) !== (user.tokenVersion ?? 0)) return reject();

    const expiresAt = payload.exp * 1000;
    if (expiresAt <= Date.now()) return reject();
    socket.data.userId = String(user._id);
    socket.data.expiresAt = expiresAt;
  } catch {
    return reject();
  }
  next();
}