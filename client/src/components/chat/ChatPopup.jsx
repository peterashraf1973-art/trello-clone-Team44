import { useInboxSync } from "../../socket/useInboxSync";
import { useEffectEvent, useEffect, useRef, useState } from "react";
import { useChat } from "../../context/chatState";
import {
  deleteConversation,
  getConversation,
  openConversation,
  sendMessage,
} from "../../api/conversations";

const errorText = (err) => err.response?.data?.message || "Something went wrong. Try again.";

export default function ChatPopup() {
  const { isOpen, close, request, list, listError, refreshUnread } = useChat();
  const [convo, setConvo] = useState(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  const selected = useRef(null);
  const version = useRef(0);

  const reset = () => {
    version.current++;
    selected.current = null;
    setConvo(null);
    setDraft("");
    setError("");
  };

  const back = () => {
    reset();
    refreshUnread();
  };

  const showConvo = async id => {
    if (selected.current !== id) reset();
    selected.current = id;
    if (document.hidden) return;
    const ticket = ++version.current;
    try {
      const data = await getConversation(id);
      if (ticket !== version.current) return;
      setConvo(data);
      setError("");
      refreshUnread();
    } catch (err) {
      if (ticket === version.current) setError(errorText(err));
    }
  };

  useInboxSync("chat:sync", event => {
    const id = selected.current;
    if (!id || (event && event.id !== id)) return;
    if (event?.action === "deleted") reset();
    else if (isOpen) void showConvo(id);
  });

  const loadSelected = useEffectEvent(showConvo);
  const handled = useRef(0);
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const start = async () => {
      if (request.userId && request.id !== handled.current) {
        try {
          const result = await openConversation(request.userId);
          if (!active) return;
          handled.current = request.id;
          await loadSelected(result.id);
        } catch (err) {
          if (active) setError(errorText(err));
        }
      } else if (selected.current) {
        await loadSelected(selected.current);
      } else {
        await refreshUnread();
      }
    };
    void start();
    return () => {
      active = false;
      version.current += 1;
    };
  }, [isOpen, request, refreshUnread]);

  useEffect(() => {
    if (isOpen) endRef.current?.scrollIntoView({ block: "end" });
  }, [isOpen, convo?.id, convo?.messages.length]);

  if (!isOpen) return null;

  const send = async e => {
    e.preventDefault();
    const text = draft.trim();
    const id = convo.id;
    if (!text || busy) return;
    setBusy(true);
    setError("");
    try {
      const message = await sendMessage(id, text);
      if (selected.current !== id) return;
      setConvo(prev => {
        if (prev?.id !== id || prev.messages.some(m => m.id === message.id)) return prev;
        return { ...prev, messages: [...prev.messages, message] };
      });
      setDraft(current => current === draft ? "" : current);
    } catch (err) {
      if (selected.current === id) setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete this conversation? The other person keeps their copy.")) return;
    try {
      await deleteConversation(convo.id);
      if (selected.current === convo.id) back();
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <section
      aria-label="Messages"
      className="fixed bottom-4 right-4 z-30 flex h-[28rem] w-80 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white text-sm shadow-xl"
    >
      <header className="flex items-center gap-2 border-b border-slate-200 bg-[#0c66e4] px-3 py-2 text-white">
        {convo && (
          <button type="button" onClick={back} aria-label="Back to conversations" className="cursor-pointer px-1 text-lg leading-none">
            ‹
          </button>
        )}
        <h2 className="mr-auto truncate font-bold">{convo ? convo.user.name : "Messages"}</h2>
        {convo && (
          <button type="button" onClick={remove} className="cursor-pointer text-xs underline">
            Delete
          </button>
        )}
        <button type="button" onClick={close} aria-label="Close messages" className="cursor-pointer px-1 text-lg leading-none">
          ×
        </button>
      </header>

      {error && <p role="alert" className="px-3 py-2 text-[#b42318]">{error}</p>}

      {!convo && (
        <div className="flex-1 overflow-y-auto">
          {listError && <p role="alert" className="p-4 text-red-700">{listError}</p>}
          {!list && !listError && !error && <p className="p-4">Loading...</p>}
          {list?.length === 0 && (
            <p className="p-4 text-[#44546f]">No conversations yet. Use &quot;Send message&quot; on a member to start one.</p>
          )}
          {list?.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => showConvo(c.id)}
              className="block w-full border-b border-slate-100 px-4 py-3 text-left cursor-pointer hover:bg-slate-100"
            >
              <span className="flex items-center justify-between gap-2">
                <span className={c.unread ? "font-bold" : "font-semibold"}>{c.user.name}</span>
                {c.unread > 0 && (
                  <span className="rounded-full bg-[#0c66e4] px-2 text-xs font-bold text-white">{c.unread}</span>
                )}
              </span>
              <span className="block truncate text-[#44546f]">{c.lastText}</span>
            </button>
          ))}
        </div>
      )}

      {convo && (
        <>
          <div className="flex flex-1 flex-col gap-2 overflow-y-auto bg-[#f4f5f7] p-3">
            {convo.messages.length === 0 && <p className="text-[#44546f]">No messages yet. Say hello.</p>}
            {convo.messages.map((m) => (
              <div key={m.id} className={`max-w-[85%] ${m.mine ? "self-end text-right" : "self-start"}`}>
                <p className={`whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-left ${m.mine ? "bg-[#0c66e4] text-white" : "bg-white border border-slate-200"}`}>
                  {m.text}
                </p>
                <span className="text-xs text-[#44546f]">
                  {m.name}, {new Date(m.createdAt).toLocaleString()}
                  {m.mine && m.read && " · Read"}
                </span>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          {convo.canSend ? (
            <form onSubmit={send} className="flex gap-2 border-t border-slate-200 p-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={2000}
                aria-label="Message"
                placeholder="Write a message"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2"
              />
              <button disabled={busy || !draft.trim()} className="rounded-md bg-[#0c66e4] px-3 py-2 font-semibold text-white cursor-pointer disabled:opacity-60">
                Send
              </button>
            </form>
          ) : (
            <p className="border-t border-slate-200 p-3 text-[#44546f]">
              You no longer share a workspace with this person, so you can't send new messages.
            </p>
          )}
        </>
      )}
    </section>
  );
}