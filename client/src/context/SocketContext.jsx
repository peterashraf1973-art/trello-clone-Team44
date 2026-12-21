import { createContext, useContext, useEffect, useMemo } from "react";
import { useAuth } from "./AuthContext";
import { getToken } from "../api/authToken";
import { createSocket } from "../socket/socket";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user, loading } = useAuth();
  const token = !loading && user?.isVerified ? getToken() : null;
  const socket = useMemo(() => token ? createSocket(token) : null, [token]);

  useEffect(() => {
    if (!socket) return;

    // Restore the correct account if another tab changes the shared session.
    function onStorage() {
      if (getToken() !== token) {
        socket.disconnect();
        window.location.reload();
      }
    }

    window.addEventListener("storage", onStorage);
    socket.connect();
    return () => {
      window.removeEventListener("storage", onStorage);
      socket.disconnect();
    };
  }, [socket, token]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSocket() {
  return useContext(SocketContext);
}