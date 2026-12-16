import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import WorkspaceShell from "../components/workspaces/WorkspaceShell";
import NameForm from "../components/workspaces/NameForm";
import { createWorkspace, listWorkspaces, summarizeWorkspace } from "../api/workspaces";

function Crown() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="#f5c84c" role="img" aria-label="You manage this workspace">
      <path d="M3 7l5 4 4-7 4 7 5-4-2 12H5L3 7z" />
    </svg>
  );
}

function SparkleIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2L14.3 8.7L21 11L14.3 13.3L12 20L9.7 13.3L3 11L9.7 8.7L12 2Z" />
      <path d="M19 15L19.9 17.6L22.5 18.5L19.9 19.4L19 22L18.1 19.4L15.5 18.5L18.1 17.6L19 15Z" />
    </svg>
  );
}

function Spinner({ className = "h-3.5 w-3.5" }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
      />
    </svg>
  );
}

function Highlight({ children }) {
  return (
    <mark className="rounded bg-yellow-200 px-1.5 py-0.5 font-semibold text-[#172b4d]">
      {children}
    </mark>
  );
}

function WorkspaceList() {
  const [workspaces, setWorkspaces] = useState(null);
  const [error, setError] = useState("");
  const [activeSummary, setActiveSummary] = useState(null);
  const [summarizingWorkspace, setSummarizingWorkspace] = useState(null);
  const [summaryError, setSummaryError] = useState("");

  useEffect(() => {
    listWorkspaces()
      .then(setWorkspaces)
      .catch(() => setError("Couldn't load your workspaces. Reload the page to try again."));
  }, []);

  const create = async (name) => {
    const created = await createWorkspace(name);
    setWorkspaces((prev) => [created, ...(prev || [])]);
  };

  const handleSummarize = async (e, workspace) => {
    e.preventDefault();
    e.stopPropagation();

    setSummaryError("");
    setActiveSummary(null);
    setSummarizingWorkspace({ id: workspace.id, name: workspace.name });
    try {
      const data = await summarizeWorkspace(workspace.id);
      setActiveSummary({
        workspaceName: workspace.name,
        boards: data.boards || [],
        text: data.summary || "",
      });
    } catch (err) {
      setSummaryError(err.response?.data?.message || `Couldn't summarize "${workspace.name}". Try again.`);
    } finally {
      setSummarizingWorkspace(null);
    }
  };

  return (
    <main className="w-full max-w-6xl mx-auto px-6 py-10 flex flex-col gap-6">
      <h1 className="text-3xl font-extrabold tracking-tight">My workspaces</h1>
      <NameForm action="Create workspace" onSubmit={create} />
      {error && <p role="alert" className="text-[#b42318]">{error}</p>}
      {summaryError && <p role="alert" className="text-[#b42318]">{summaryError}</p>}

      {summarizingWorkspace && (
        <section
          aria-live="polite"
          className="rounded-lg border border-indigo-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold text-indigo-600">
            <Spinner className="h-4 w-4" />
            <span>
              AI is thinking and summarizing <span className="underline">{summarizingWorkspace.name}</span>...
            </span>
          </div>
          <div className="mt-4 flex flex-col gap-2.5 animate-pulse">
            <div className="h-4 w-32 rounded bg-yellow-100" />
            <div className="h-10 w-full rounded bg-slate-100" />
            <div className="h-10 w-5/6 rounded bg-slate-100" />
          </div>
        </section>
      )}

      {!summarizingWorkspace && activeSummary && (
        <section className="rounded-lg border border-indigo-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-1.5 text-sm font-bold text-indigo-600">
              <SparkleIcon className="h-4 w-4" />
              <h2>Summary: {activeSummary.workspaceName}</h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveSummary(null)}
              className="text-xs font-medium text-[#44546f] hover:text-[#172b4d] cursor-pointer"
            >
              Dismiss
            </button>
          </div>

          {activeSummary.boards.length > 0 ? (
            <div className="mt-4 flex flex-col gap-5 text-sm text-[#172b4d]">
              {activeSummary.boards.map((board, bIdx) => (
                <div key={bIdx} className="flex flex-col gap-2">
                  <div className="text-sm">
                    <Highlight>{board.boardName}</Highlight>
                  </div>

                  {board.cards?.length > 0 ? (
                    <div className="overflow-x-auto rounded-md border border-slate-200">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-[#44546f]">
                            <th className="px-3.5 py-2">Card</th>
                            <th className="px-3.5 py-2">Due Date</th>
                            <th className="px-3.5 py-2">Description</th>
                            <th className="px-3.5 py-2">Suggestion</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {board.cards.map((card, cIdx) => (
                            <tr key={cIdx} className="align-top hover:bg-slate-50/60">
                              <td className="px-3.5 py-2.5 whitespace-nowrap">
                                <Highlight>{card.name}</Highlight>
                              </td>
                              <td className="px-3.5 py-2.5 whitespace-nowrap font-medium text-red-600">
                                {card.dueDate}
                              </td>
                              <td className="px-3.5 py-2.5 text-[#172b4d]">
                                {card.description}
                              </td>
                              <td className="px-3.5 py-2.5 italic text-[#0c66e4]">
                                {card.suggestion}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="pl-2 text-xs text-[#44546f]">No cards in this board.</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#172b4d]">
              {activeSummary.text}
            </div>
          )}
        </section>
      )}

      {!error && workspaces === null && <p>Loading...</p>}
      {workspaces?.length === 0 && (
        <p className="text-[#44546f]">No workspaces yet. Name one above to get started.</p>
      )}
      <ul className="grid gap-4 md:grid-cols-3">
        {workspaces?.map((w) => {
          const isThisSummarizing = summarizingWorkspace?.id === w.id;
          return (
            <li key={w.id} className="group relative">
              <Link
                to={`/workspaces/${w.id}`}
                className="flex justify-between items-center gap-3 rounded-lg bg-white border border-slate-200 px-5 py-4 pr-36 font-bold shadow-sm transition-colors hover:border-indigo-400"
              >
                <span className="break-all">{w.name}</span>
                {w.role !== "member" && <Crown />}
              </Link>
              <button
                type="button"
                onClick={(e) => handleSummarize(e, w)}
                disabled={Boolean(summarizingWorkspace)}
                className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition-all hover:brightness-110 hover:shadow-md hover:shadow-indigo-500/35 active:scale-95 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
              >
                {isThisSummarizing ? (
                  <>
                    <Spinner />
                    <span>Thinking...</span>
                  </>
                ) : (
                  <>
                    <SparkleIcon />
                    <span>Summarize</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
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