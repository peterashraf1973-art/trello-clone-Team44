import { useEffect, useState } from "react";
import { X, AlignLeft, Clock, Trash2, CheckCircle2, Users } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { toDateString, isOverdue } from "../../utils/dueDate";

// The popup that opens when you click a card (rule CRD-2).
// Labels, assignees and comments are added here later by their own components.
export default function CardModal({ card, boardTitle, isAdmin, onClose, onUpdate, onDone, onDelete }) {
  const { user } = useAuth();
  const myId = String(user?._id || user?.id);
  const readOnly = !isAdmin;
  const doneBy = card.readyForReview?.by ? String(card.readyForReview.by._id || card.readyForReview.by) : null;
  const canUndo = isAdmin || doneBy === myId;
  const assignees = card.assignees || [];
  const [titleDraft, setTitle] = useState(null);
  const title = titleDraft ?? card.title;
  const [editingDesc, setEditingDesc] = useState(false);
  const [desc, setDesc] = useState(card.description || "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e) => {
      const typing = ["INPUT", "TEXTAREA"].includes(e.target.tagName);
      if (e.key === "Escape" && !typing) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const run = async (fn) => {
    try {
      setError("");
      await fn();
      return true;
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
      return false;
    }
  };

  const saveTitle = async () => {
    const t = title.trim();
    if (!t || t === card.title) return setTitle(null);
    if (t !== card.title) {
      await run(() => onUpdate(card._id, { title: t }));
      setTitle(null);
    }
  };

  const saveDesc = async () => {
    const ok = await run(() => onUpdate(card._id, { description: desc }));
    if (ok) setEditingDesc(false);
  };

  const setDue = (value) =>
    run(() => onUpdate(card._id, { dueDate: value || null }));

  const due = toDateString(card.dueDate);
  const labels = card.labels || [];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 overflow-y-auto flex justify-center items-start pt-12 pb-12 px-4"
      onClick={onClose}
    >
      <div
        className="bg-[#f4f5f7] rounded-xl w-full max-w-2xl p-6 relative cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-500 hover:text-gray-800"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <input
          value={title}
          readOnly={readOnly}
          maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={saveTitle}
          onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
          className="w-full text-xl font-semibold bg-transparent rounded px-2 py-1 pr-8 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0079bf]"
        />
        <p className="text-sm text-gray-500 px-2 mb-4">in board {boardTitle}</p>

        {error && <p className="text-sm text-red-600 bg-red-50 rounded px-3 py-2 mb-3">{error}</p>}

        {labels.length > 0 && (
          <div className="flex flex-wrap gap-1 px-2 mb-4">
            {labels.map((l, i) => (
              <span
                key={l._id || i}
                style={{ backgroundColor: l.color || "#9ca3af" }}
                className="text-white text-xs font-medium rounded px-2 py-1"
              >
                {l.name}
              </span>
            ))}
          </div>
        )}

        {/* Due date */}
        <div className="px-2 mb-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-1">
            <Clock size={16} /> Due date
          </h3>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={due}
              disabled={readOnly}
              onChange={(e) => setDue(e.target.value)}
              className={`rounded border px-2 py-1 text-sm ${
                isOverdue(card.dueDate) ? "border-red-400 bg-red-50" : "border-gray-300 bg-white"
              }`}
            />
            {due && !readOnly && (
              <button onClick={() => setDue(null)} className="text-sm text-gray-600 hover:underline">
                Clear
              </button>
            )}
            {isOverdue(card.dueDate) && <span className="text-xs text-red-600">Overdue</span>}
          </div>
        </div>

        {/* Assigned people */}
        <div className="px-2 mb-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-1">
            <Users size={16} /> Assigned to
          </h3>
          {assignees.length === 0 ? (
            <p className="text-sm text-gray-500">Nobody yet.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {assignees.map((a) => (
                <li key={a._id} className="rounded-full bg-white px-3 py-1 text-sm shadow-sm">
                  {a.name}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Mark as done */}
        <div className="px-2 mb-5">
          {card.readyForReview ? (
            <div className="flex items-center gap-3 text-sm">
              <span className="flex items-center gap-1 text-[#1f845a] font-semibold">
                <CheckCircle2 size={16} /> Marked as done, ready for review
              </span>
              {canUndo && (
                <button onClick={() => run(() => onDone(card._id, true))} className="text-gray-600 hover:underline">
                  Undo
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={() => run(() => onDone(card._id, false))}
              className="flex items-center gap-2 rounded bg-[#1f845a] px-3 py-1.5 text-sm font-semibold text-white"
            >
              <CheckCircle2 size={16} /> Mark as done
            </button>
          )}
        </div>

        {/* Description */}
        <div className="px-2 mb-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-1">
            <AlignLeft size={16} /> Description
          </h3>
          {editingDesc ? (
            <>
              <textarea
                autoFocus
                value={desc}
                maxLength={5000}
                onChange={(e) => setDesc(e.target.value)}
                rows={5}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#0079bf]"
              />
              <div className="flex items-center gap-2 mt-2">
                <button onClick={saveDesc} className="bg-[#0079bf] text-white text-sm px-3 py-1 rounded">
                  Save
                </button>
                <button
                  onClick={() => {
                    setDesc(card.description || "");
                    setEditingDesc(false);
                  }}
                  className="text-sm text-gray-600"
                >
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <div
              onClick={() => {
                if (readOnly) return;
                setDesc(card.description || "");
                setEditingDesc(true);
              }}
              className="text-sm rounded bg-gray-200/60 hover:bg-gray-200 px-3 py-2 min-h-[3rem] whitespace-pre-wrap cursor-pointer"
            >
              {card.description || (readOnly ? "No description." : "Add a more detailed description...")}
            </div>
          )}
        </div>

        {/* Creator info */}
        {(card.creator || card.createdAt) && (
          <p className="text-xs text-gray-500 px-2 mb-4">
            Created
            {card.creator?.name ? ` by ${card.creator.name}` : ""}
            {card.createdAt ? ` on ${new Date(card.createdAt).toLocaleDateString()}` : ""}
          </p>
        )}

        {/* Delete with confirmation */}
        {!readOnly && (
          <div className="px-2 pt-3 border-t border-gray-300">
            {confirmDelete ? (
              <div className="flex items-center gap-3 text-sm">
                <span className="text-gray-700">Delete this card for good?</span>
                <button
                  onClick={() => run(() => onDelete(card._id))}
                  className="bg-red-600 text-white px-3 py-1 rounded"
                >
                  Yes, delete
                </button>
                <button onClick={() => setConfirmDelete(false)} className="text-gray-600">
                  No
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-red-600"
              >
                <Trash2 size={16} /> Delete card
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}