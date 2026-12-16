import { Clock, AlignLeft } from "lucide-react";
import { isOverdue, formatDue } from "../../utils/dueDate";

const initialsOf = (name = "") =>
  name.split(" ").filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join("") || "?";

export default function Card({ card, onOpen }) {
  const overdue = isOverdue(card.dueDate);
  const labels = card.labels || [];
  const assignees = card.assignees || [];
  // The server says which cards this person may open. Others are greyed out.
  const locked = card.canOpen === false;

  return (
    <div
      onClick={() => !locked && onOpen(card._id)}
      title={locked ? "Not assigned to you" : undefined}
      aria-disabled={locked || undefined}
      className={
        locked
          ? "bg-gray-100 rounded-lg px-3 py-2 text-sm text-gray-400 cursor-not-allowed opacity-70"
          : "bg-white rounded-lg shadow px-3 py-2 text-sm text-gray-800 cursor-pointer hover:bg-gray-50"
      }
    >
      {labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-1">
          {labels.map((l, i) => (
            <span
              key={l._id || i}
              style={{ backgroundColor: l.color || "#9ca3af" }}
              className="text-white text-xs font-medium rounded px-2 py-0.5"
            >
              {l.name}
            </span>
          ))}
        </div>
      )}

      <p className="break-words">{card.title}</p>

      {(card.dueDate || card.description || assignees.length > 0) && (
        <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
          {card.dueDate && (
            <span
              className={`flex items-center gap-1 rounded px-1.5 py-0.5 ${
                overdue ? "bg-red-100 text-red-700" : "bg-gray-100"
              }`}
              title={overdue ? "Overdue" : "Due date"}
            >
              <Clock size={12} />
              {formatDue(card.dueDate)}
            </span>
          )}
          {card.description && <AlignLeft size={14} title="Has a description" />}
          {assignees.length > 0 && (
            <span className="ml-auto flex -space-x-1">
              {assignees.map((a) => (
                <span
                  key={a._id}
                  title={a.name}
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-[#227d9b] text-[10px] font-bold text-white ring-2 ring-white"
                >
                  {initialsOf(a.name)}
                </span>
              ))}
            </span>
          )}
        </div>
      )}
    </div>
  );
}