import { useCallback, useMemo, useState } from "react";
import { listConversations } from "../api/conversations";
import { ChatContext } from "./chatState";

export function ChatProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [request, setRequest] = useState({ id: 0, userId: null });
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(
    () =>
      listConversations()
        .then((data) => setUnread(data.unread))
        .catch(() => {}),
    []
  );

  const value = useMemo(
    () => ({
      isOpen,
      request,
      unread,
      setUnread,
      refreshUnread,
      toggle: () => setIsOpen((open) => !open),
      close: () => setIsOpen(false),
      openWith: (userId) => {
        setRequest((prev) => ({ id: prev.id + 1, userId }));
        setIsOpen(true);
      },
    }),
    [isOpen, request, unread, refreshUnread]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}