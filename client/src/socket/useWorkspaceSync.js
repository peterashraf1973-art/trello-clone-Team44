import { useEffect, useEffectEvent } from "react";
import { useSocket } from "../context/SocketContext";

export function useWorkspaceSync(onSync) {
  const socket = useSocket();

  const handle = useEffectEvent(onSync);

  useEffect(() => {
    if (!socket) return;

    const listener = (event) => handle(event);

    socket.on("workspace:sync", listener);

    return () => {
      socket.off("workspace:sync", listener);
    };
  }, [socket]);
}