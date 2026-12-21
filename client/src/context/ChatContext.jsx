import { useCallback, useMemo, useRef, useState } from "react";
import { listConversations } from "../api/conversations";
import { useInboxSync } from "../socket/useInboxSync";
import { ChatContext } from "./chatState";

export function ChatProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [request, setRequest] = useState({ id: 0, userId: null });
  const [inbox, setInbox] = useState(null);
  const [listError, setListError] = useState("");
  const version = useRef(0);

  const refreshUnread = useCallback(() => {
    const ticket = ++version.current;
    return listConversations()
      .then(data => {
        if (ticket !== version.current) return;
        setInbox(data);
        setListError("");
      })
      .catch(() => {
        if (ticket === version.current) setListError("Couldn't load your messages.");
      });
  }, []);

  useInboxSync("chat:sync", refreshUnread);

  const value = useMemo(
    () => ({
      isOpen,
      request,
      unread: inbox?.unread ?? 0,
      list: inbox?.items,
      listError,
      refreshUnread,
      toggle: () => setIsOpen(open => !open),
      close: () => setIsOpen(false),
      openWith: userId => {
        setRequest(prev => ({ id: prev.id + 1, userId }));
        setIsOpen(true);
      },
    }),
    [isOpen, request, inbox, listError, refreshUnread]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}