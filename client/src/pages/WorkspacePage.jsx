import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import WorkspaceShell from "../components/workspaces/WorkspaceShell";
import NameForm from "../components/workspaces/NameForm";
import BoardsSlot from "../components/workspaces/BoardsSlot";
import { getWorkspace, renameWorkspace, setViewSetting } from "../api/workspaces";

const VIEWS = [
  { value: "all", label: "Whole workspace" },
  { value: "assigned", label: "Only my cards" },
];

function WorkspaceContent({ id }) {
  const [workspace, setWorkspace] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [viewError, setViewError] = useState("");
  const [renaming, setRenaming] = useState(false);

  useEffect(() => {
    getWorkspace(id)
      .then(setWorkspace)
      .catch((err) =>
        setLoadError(err.response?.status === 404 ? "Workspace not found." : "Couldn't load this workspace. Reload to try again.")
      );
  }, [id]);

  if (loadError) return <p role="alert" className="p-6 text-[#b42318]">{loadError}</p>;
  if (!workspace) return <p className="p-6">Loading...</p>;

  const rename = async (name) => {
    await renameWorkspace(id, name);
    setWorkspace((prev) => ({ ...prev, name }));
    setRenaming(false);
  };

  // Reload after saving, because the server decides which cards each view includes.
  const changeView = async (view) => {
    setViewError("");
    try {
      await setViewSetting(id, view);
      setWorkspace(await getWorkspace(id));
    } catch {
      setViewError("Couldn't change the view. Try again.");
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl flex flex-col gap-4 py-8">
      <div className="px-6 flex flex-wrap items-center justify-between gap-3">
        {renaming ? (
          <div className="flex flex-wrap gap-2">
            <NameForm initial={workspace.name} action="Save name" onSubmit={rename} />
            <button onClick={() => setRenaming(false)} className="px-3 cursor-pointer">Cancel</button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold break-all">{workspace.name}</h1>
            {workspace.role !== "member" && (
              <button onClick={() => setRenaming(true)} className="text-sm text-[#0c66e4] underline cursor-pointer">
                Rename
              </button>
            )}
          </div>
        )}

        {workspace.role === "member" && (
          <div role="group" aria-label="Card view" className="flex rounded-lg border border-[#0c66e4] overflow-hidden text-sm">
            {VIEWS.map((v) => (
              <button
                key={v.value}
                aria-pressed={workspace.view === v.value}
                onClick={() => changeView(v.value)}
                className={`px-3 py-2 cursor-pointer ${workspace.view === v.value ? "bg-[#0c66e4] text-white" : "bg-white text-[#0c66e4]"}`}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {viewError && <p role="alert" className="px-6 text-sm text-[#b42318]">{viewError}</p>}

      <BoardsSlot boards={workspace.boards} role={workspace.role} view={workspace.view} />
    </main>
  );
}

export default function WorkspacePage() {
  const { workspaceId } = useParams();
  return (
    <WorkspaceShell>
      <WorkspaceContent key={workspaceId} id={workspaceId} />
    </WorkspaceShell>
  );
}