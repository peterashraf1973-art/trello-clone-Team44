import { useWorkspaceSync } from "../socket/useWorkspaceSync";
import SummaryPanel from "../components/workspaces/SummaryPanel";
import { useCallback, useEffect,useRef,useState,} from "react";
import {  NavLink,  useMatch, useNavigate,  useOutlet,} from "react-router-dom";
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


function WorkspaceLayout() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("Loading…");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [width, setWidth] = useState(280);
  const [collapsed, setCollapsed] = useState(false);
  const [summaryId, setSummaryId] = useState(null);
  const summary = items.find(w => w.id === summaryId);

const currentId =
  useMatch("/workspaces/:workspaceId")?.params.workspaceId;

const request = useRef(0);

const reload = useCallback(() => {
  const ticket = ++request.current;

  listWorkspaces()
    .then(data => {
      if (ticket !== request.current) return;

      setItems(data);
      setStatus("");

      setSummaryId(id =>
        data.some(w => w.id === id) ? id : null
      );
    })
    .catch(() => {
      if (ticket === request.current) {
        setStatus(
          "Couldn’t refresh workspaces. Reload to try again."
        );
      }
    });
}, []);

useEffect(() => {
  reload();

  return () => {
    request.current += 1;
  };
}, [reload]);

useWorkspaceSync(({ id, removed }) => {
  if (removed) {
    setItems(list =>
      list.filter(w => w.id !== id)
    );

    setSummaryId(prev =>
      prev === id ? null : prev
    );

    if (currentId === id) {
      navigate("/workspaces", { replace: true });
    }
  }

  reload();
});

  const content = useOutlet({
    updateName(id, name) {
      setItems(list => list.map(w => w.id === id ? { ...w, name } : w));
    },
    removeWorkspace(id) {
      setItems(list => list.filter(w => w.id !== id));
    },
  });

  async function create(name) {
    const workspace = await createWorkspace(name);
    setItems(list => [workspace,...list.filter(w => w.id !== workspace.id),]);   
    setQuery("");
    setCreating(false);
    navigate("/workspaces/" + workspace.id);
  }

  const filtered = items.filter(w => w.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="relative flex flex-1 min-h-0">
      <aside className="relative shrink-0 border-r border-slate-200 bg-white" style={{ width: collapsed ? 32 : width }}>
        <div hidden={collapsed} className="h-full overflow-y-auto p-4 text-sm">
          <h2 className="mt-1 mb-5 text-lg font-bold">My workspaces</h2>
          <input type="search" aria-label="Search workspaces" placeholder="Search workspaces"
            className="w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-blue-600"
            value={query} onChange={e => setQuery(e.target.value)} />
          <button className="my-3 w-full rounded-md bg-blue-50 py-2 font-semibold text-[#0c66e4] hover:bg-blue-100 cursor-pointer"
            aria-expanded={creating} onClick={() => setCreating(!creating)}>
            {creating ? "Cancel" : "+ Create workspace"}
          </button>
          {creating && <NameForm action="Create workspace" onSubmit={create} />}
          <nav aria-label="Workspaces" className="mt-2 space-y-1 border-t border-slate-200 pt-3">
            {status || (!filtered.length && (items.length ? "No matching workspaces." : "No workspaces yet."))}
            {filtered.map(w => (
              <div key={w.id} className="relative">
                <NavLink to={"/workspaces/" + w.id}
                  className="flex items-center gap-2 rounded-md py-3 pl-2 pr-10 font-semibold hover:bg-slate-100 aria-[current=page]:bg-blue-100 aria-[current=page]:text-blue-800">
                  <span className="truncate" title={w.name}>{w.name}</span>
                  {w.role === "owner" && <Crown />}
                </NavLink>
                <button title="Summarize workspace" aria-label={"Summarize " + w.name}
                  onClick={() => setSummaryId(w.id)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 size-8 rounded-lg text-xl text-violet-600 hover:bg-violet-100 cursor-pointer">✦</button>
              </div>
            ))}
          </nav>
        </div>
        {!collapsed && <div role="separator" aria-orientation="vertical" aria-label="Resize workspace sidebar"
          title="Drag to resize or double-click to reset"
          className="absolute inset-y-0 -right-1 z-10 w-2 touch-none cursor-col-resize hover:bg-blue-400/50 active:bg-blue-400/50"
          onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={e => {
             if (e.currentTarget.hasPointerCapture(e.pointerId)) setWidth(Math.max(220, Math.min(420, e.clientX)));
          }}
          onDoubleClick={() => setWidth(280)} />}
        <button aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-5 z-10 size-6 rounded-full border border-slate-200 bg-white shadow-sm text-xl leading-none cursor-pointer hover:bg-blue-50">
          {collapsed ? "›" : "‹"}
        </button>
      </aside>
      <div className="min-w-0 flex-1 overflow-auto">
        {content || <main className="grid h-full place-content-center text-center p-6">
          <h1 className="text-2xl font-bold">Pick a workspace</h1>
          <p className="mt-2 text-slate-600">Select a workspace in the sidebar to see its boards and cards.</p>
        </main>}
      </div>
      {summary && <SummaryPanel key={summary.id} workspace={summary} close={() => setSummaryId(null)} />}
    </div>
  );
}

export default function WorkspacesPage() {
  return <WorkspaceShell fullHeight><WorkspaceLayout /></WorkspaceShell>;
}