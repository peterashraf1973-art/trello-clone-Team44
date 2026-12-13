import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import WorkspaceShell from "../components/workspaces/WorkspaceShell";
import NameForm from "../components/workspaces/NameForm";
import { createWorkspace, listWorkspaces } from "../api/workspaces";

function Crown() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="#f5c84c" role="img" aria-label="You manage this workspace">
      <path d="M3 7l5 4 4-7 4 7 5-4-2 12H5L3 7z" />
    </svg>
  );
}

function WorkspaceList() {
  const [workspaces, setWorkspaces] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    listWorkspaces()
      .then(setWorkspaces)
      .catch(() => setError("Couldn't load your workspaces. Reload the page to try again."));
  }, []);

  const create = async (name) => {
    const created = await createWorkspace(name);
    setWorkspaces((prev) => [created, ...(prev || [])]);
  };

  return (
    <main className="w-full max-w-6xl mx-auto px-6 py-10 flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold tracking-tight">My workspaces</h1>
      <NameForm action="Create workspace" onSubmit={create} />
      {error && <p role="alert" className="text-[#b42318]">{error}</p>}
      {!error && workspaces === null && <p>Loading...</p>}
      {workspaces?.length === 0 && (
        <p className="text-[#44546f]">No workspaces yet. Name one above to get started.</p>
      )}
      <ul className="grid gap-4 md:grid-cols-3">
        {workspaces?.map((w) => (
          <li key={w.id}>
            <Link
              to={`/workspaces/${w.id}`}
              className="flex justify-between items-center gap-3 rounded-lg bg-white border border-slate-200 px-5 py-4 font-bold shadow-sm hover:border-[#0c66e4]"
            >
              <span className="break-all">{w.name}</span>
              {w.role !== "member" && <Crown />}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function WorkspacesPage() {
  return (
    <WorkspaceShell>
      <WorkspaceList />
    </WorkspaceShell>
  );
}