import { useWorkspaceSync } from "../socket/useWorkspaceSync";
import {  useCallback,  useEffect,  useRef, useState,} from "react";
import {  useNavigate,  useParams,  useOutletContext,} from "react-router-dom";
import NameForm from "../components/workspaces/NameForm";
import BoardsSlot from "../components/workspaces/BoardsSlot";
import MembersPanel from "../components/workspaces/MembersPanel";
import { DeleteAction, LeaveAction } from "../components/workspaces/WorkspaceActions";
import { getWorkspace, listInvites, renameWorkspace, setViewSetting } from "../api/workspaces";

const VIEWS = [
  { value: "all", label: "Whole workspace" },
  { value: "assigned", label: "Only my cards" },
];

async function load(id) {
  const data = await getWorkspace(id);
  return [data, data.role === "member" ? [] : await listInvites(id)];
}

function WorkspaceContent({ id }) {
  const { updateName } = useOutletContext();
  const [workspace, setWorkspace] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [viewError, setViewError] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [invites, setInvites] = useState([]);
  const [showMembers, setShowMembers] = useState(false);
  const [cardsVersion, setCardsVersion] = useState(0);

  const navigate = useNavigate();

const request = useRef(0);

const refresh = useCallback(() => {
  const ticket = ++request.current;

  return load(id)
    .then(([data, pending]) => {
      if (ticket !== request.current) return;

      setWorkspace(data);
      setInvites(pending);
      setLoadError("");

      if (data.role === "member") {
        setRenaming(false);
      }
    })
    .catch(err => {
      if (ticket !== request.current) return;

      if ([403, 404].includes(err.response?.status)) {
        navigate("/workspaces", { replace: true });
        return;
      }

      setLoadError(
        "Couldn't refresh this workspace. Reload to try again."
      );
    });
}, [id, navigate]);

useEffect(() => {
  void refresh();

  return () => {
    request.current += 1;
  };
}, [refresh]);

useWorkspaceSync(event => {
  if (
    !event.removed &&
    (!event.id || event.id === id)
  ) {
    void refresh();
  }
});

  if (loadError) return <p role="alert" className="p-6 text-[#b42318]">{loadError}</p>;
  if (!workspace) return <p className="p-6">Loading...</p>;

  const rename = async (name) => {
    await renameWorkspace(id, name);
    updateName(id, name);
    setWorkspace((prev) => ({ ...prev, name }));
    setRenaming(false);
  };

  const changeView = async (view) => {
    setViewError("");
    try {
      await setViewSetting(id, view);
      await refresh();
    } catch {
      setViewError("Couldn't change the view. Try again.");
    }
  };

   return (
    <main className="w-full min-w-0 flex flex-col gap-4 py-8">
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

        <div className="ml-auto flex flex-wrap items-center gap-3">
        <DeleteAction workspace={workspace} />
        <button
          onClick={() => setShowMembers((open) => !open)}
          aria-expanded={showMembers}
          className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold cursor-pointer hover:bg-slate-50"
        >
          Members
          {invites.length > 0 && (
            <span aria-label={`${invites.length} pending requests`} className="rounded-full bg-[#0c66e4] px-2 text-xs text-white">
              {invites.length}
            </span>
            )}
        </button>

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

        <LeaveAction workspace={workspace} />
        </div>
      </div>
      {viewError && <p role="alert" className="px-6 text-sm text-[#b42318]">{viewError}</p>}

      {showMembers && (
        <MembersPanel
          key={workspace.role}
          workspace={workspace}
          invites={invites}
          onChange={refresh}
          onAssigned={async () => {
            await refresh();
            setCardsVersion((v) => v + 1);
          }}
           />
      )}
      
      <BoardsSlot boards={workspace.boards} role={workspace.role} view={workspace.view} version={cardsVersion} />

    </main>
  );
}

export default function WorkspacePage() {
  const { workspaceId } = useParams();
  return (
      <WorkspaceContent key={workspaceId} id={workspaceId} />
  );
}
