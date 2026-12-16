import { useEffect } from "react";
import { useChat } from "../../context/chatState";

export default function ChatButton() {
  const { unread, toggle, isOpen, refreshUnread } = useChat();

  useEffect(() => {
    refreshUnread();
  }, [refreshUnread]);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={isOpen}
      aria-label={`Messages, ${unread} unread`}
      className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#44546f] hover:bg-slate-100 cursor-pointer"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
      {unread > 0 && (
        <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-[#b42318] px-1 text-[10px] font-bold text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  );
}