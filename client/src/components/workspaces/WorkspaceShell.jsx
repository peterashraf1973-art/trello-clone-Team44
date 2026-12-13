import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

// Header and login guard for the workspace pages.
export default function WorkspaceShell({ children }) {
  const { user, loading, logout } = useAuth();

  if (loading) return <p className="p-6">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.isVerified) return <Navigate to="/verify-email" replace />;

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-[#172b4d] flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/workspaces" className="text-xl font-bold tracking-tight text-[#0c66e4]">Orbito</Link>
          <div className="flex items-center gap-3 text-sm">
            <Link to="/profile" className="px-3 py-2 font-medium text-[#44546f] hover:text-[#172b4d]">{user.name}</Link>
            <button onClick={logout} className="rounded-md px-4 py-2 font-semibold hover:bg-slate-100 cursor-pointer">Log out</button>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}