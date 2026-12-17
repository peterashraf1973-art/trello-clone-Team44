import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import NotificationBell from "../notifications/NotificationBell";
import ChatButton from "../chat/ChatButton";
import ChatPopup from "../chat/ChatPopup";
import { ChatProvider } from "../../context/ChatContext";

export default function WorkspaceShell({ children, fullHeight = false }) {
  const { user, loading, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [failedUrl, setFailedUrl] = useState(null);
  const menuRef = useRef(null);

  const avatarUrl = user?.profile?.avatarUrl || "";
  const displayName = user?.profile?.publicName || user?.name || "";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join("");

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutsideClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === "Escape") setMenuOpen(false);
       }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  if (loading) return <p className="p-6">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.isVerified) return <Navigate to="/verify-email" replace />;

  return (
    <ChatProvider>
      <div className={`${fullHeight ? "h-dvh overflow-hidden" : "min-h-screen"} bg-[#f4f5f7] text-[#172b4d] flex flex-col`}>
        <header className="shrink-0 border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <Link to="/workspaces" className="text-xl font-bold tracking-tight text-[#0c66e4]">Orbito</Link>
            <div className="flex items-center gap-2">
            <NotificationBell />
            <ChatButton />
            <div className="relative flex items-center text-sm" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
                className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-slate-300 bg-[#227d9b] text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                >
                {avatarUrl && avatarUrl !== failedUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName || user.name}
                    onError={() => setFailedUrl(avatarUrl)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials || "U"
                )}
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-20 mt-2 w-48 rounded-lg border border-slate-200 bg-white py-1.5 shadow-lg"
                >
                  <Link
                    role="menuitem"
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2 font-medium text-[#172b4d] hover:bg-slate-100"
                  >
                    Profile settings
                  </Link>
                  <button
                    type="button"
                        role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                    className="block w-full px-4 py-2 text-left font-semibold text-[#b42318] hover:bg-slate-100 cursor-pointer"
                  >
                    Log out
                  </button>
                </div>
              )}
            </div>
            </div>
          </div>
        </header>
        {children}
        <ChatPopup />
      </div>
    </ChatProvider>
  );
}