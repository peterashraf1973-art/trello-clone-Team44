import { useEffect, useEffectEvent } from "react";
import { useSocket } from "../context/SocketContext";

// The server sends an empty workspace sync once personal rooms are ready.
export function useInboxSync(eventName, refresh) {
  const socket = useSocket();
  const run = useEffectEvent(refresh);

  useEffect(() => {
    const update = event => run(event);
    const ready = event => {
      if (!event.id) run();
    };
    const visible = () => {
      if (!document.hidden) run();
    };
    document.addEventListener("visibilitychange", visible);
    socket?.on(eventName, update);
    socket?.on("workspace:sync", ready);
    return () => {
      document.removeEventListener("visibilitychange", visible);
      socket?.off(eventName, update);
      socket?.off("workspace:sync", ready);
    };
  }, [eventName, socket]);
}