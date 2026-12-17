import { useEffect, useState } from "react";
import { summarizeWorkspace } from "../../api/workspaces";

function SummaryBody({ id }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    let active = true;
    // Defer until mounted so development StrictMode doesn't send two AI requests.
    const timer = setTimeout(() => {
      summarizeWorkspace(id).then(data => {
        if (active) setResult(data);
      }).catch(err => {
        if (active) setError(err.response?.data?.message || "Couldn’t summarize this workspace. Try again.");
      });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id, generation]);

  const boards = result?.boards || [];
  const text = boards.length ? boards.map(board => [
    board.boardName,
    ...(board.cards?.length ? board.cards.map(card =>
      [card.name, card.dueDate, card.description, card.suggestion].filter(Boolean).join("\n")
    ) : ["No cards in this board."])
  ].join("\n\n")).join("\n\n") : result?.summary;
  
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Clipboard unavailable. Select the summary to copy it manually.");
    }
  }

  return <>
    <div className="flex-1 overflow-y-auto p-5 text-sm leading-relaxed wrap-anywhere" aria-live="polite">
      {error ? <p role="alert" className="text-red-700">{error}</p> :
        !result ? <p>Generating summary…</p> :
        boards.length ? boards.map((board, i) => (
          <section key={i} className="mb-5">
            <h3 className="font-bold text-base">{board.boardName}</h3>
            {board.cards?.length ? board.cards.map((card, j) => (
              <article key={j} className="mt-2 space-y-1 rounded-lg border border-slate-200 p-3">
                <h4 className="font-semibold">{card.name}</h4>
                <p className="text-red-700">{card.dueDate}</p>
                <p>{card.description}</p>
                <p className="text-blue-700">{card.suggestion}</p>
              </article>
            )) : <p>No cards in this board.</p>}
          </section>
        )) : <p className="whitespace-pre-line">{text || "No summary available."}</p>}
    </div>
    <footer className="flex flex-wrap gap-2 border-t border-slate-200 p-4 text-sm font-semibold">
         <button className="cursor-pointer rounded-md border border-slate-300 px-4 py-2 disabled:opacity-50" disabled={!text} onClick={copy}>Copy</button>
      <button className="cursor-pointer rounded-md bg-violet-600 text-white px-4 py-2 disabled:opacity-50"
        disabled={!result && !error} onClick={() => {
          setResult(null);
          setError("");
          setCopyStatus("");
          setGeneration(n => n + 1);
        }}>Regenerate</button>
      <span role="status" className="self-center">{copyStatus}</span>
    </footer>
  </>;
}

export default function SummaryPanel({ workspace, close }) {
  useEffect(() => {
    function escape(event) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [close]);

  return (
    <aside aria-label="AI summary" className="absolute inset-y-0 right-0 z-10 flex w-96 max-w-full shrink-0 flex-col border-l border-slate-200 bg-white shadow-lg lg:static lg:w-[32vw] lg:max-w-96 transition-transform starting:translate-x-full motion-reduce:transition-none">
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-5">
        <div className="min-w-0">
          <p className="font-semibold text-violet-700">✦ AI Summary</p>
          <h2 className="mt-1 text-lg font-bold break-all">{workspace.name}</h2>
        </div>
        <button aria-label="Close summary" className="text-2xl cursor-pointer" onClick={close}>×</button>
          </div>
      <SummaryBody id={workspace.id} />
    </aside>
  );
}
