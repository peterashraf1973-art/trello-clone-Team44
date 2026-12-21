import { useInboxSync } from "../../socket/useInboxSync";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listNotifications, markNotificationRead } from "../../api/notifications";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const boxRef = useRef(null);
  const navigate = useNavigate();

  const version = useRef(0);
  const load = () => {
    const ticket = ++version.current;
    return listNotifications()
      .then(result => {
        if (ticket !== version.current) return;
        setData(result);
        setError("");
      })
      .catch(() => {
        if (ticket === version.current) setError("Couldn't load notifications.");
      });
  };

  useInboxSync("notifications:sync", load);

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.key === "Escape" || (e.type === "mousedown" && !boxRef.current?.contains(e.target))) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const toggle = () => {
    if (!open) load();
    setOpen(!open);
  };

  const openItem = async (item) => {
    if (!item.read) {
      await markNotificationRead(item._id).catch(() => {});
      await load();
    }
    if (item.workspace && item.type !== "removed") {
      setOpen(false);
      navigate(`/workspaces/${item.workspace}`);
    }
  };

  const unread = data?.unread || 0;

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={`Notifications, ${unread} unread`}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#44546f] hover:bg-slate-100 cursor-pointer"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-[#b42318] px-1 text-[10px] font-bold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-20 mt-2 max-h-96 w-72 overflow-y-auto rounded-lg border border-slate-200 bg-white text-sm shadow-lg">
          {error && <p role="alert" className="p-4 text-[#b42318]">{error}</p>}
          {!error && !data && <p className="p-4">Loading...</p>}
          {!error && data?.items.length === 0 && <p className="p-4 text-[#44546f]">No notifications yet.</p>}
          {data?.items.map((item) => (
            <button
              key={item._id}
              type="button"
              onClick={() => openItem(item)}
              className={`block w-full border-b border-slate-100 px-4 py-3 text-left cursor-pointer hover:bg-slate-100 ${item.read ? "text-[#44546f]" : "bg-blue-50 font-semibold"}`}
            >
              {item.text}
              <span className="block text-xs font-normal text-[#44546f]">
                {new Date(item.createdAt).toLocaleString()}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}