import { useState } from "react";
import { Trash2, ChevronLeft, ChevronRight } from "lucide-react";

export default function BoardHeader({ title, isAdmin, onMoveLeft, onMoveRight, onRename, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(title);
  const [error, setError] = useState("");

  const save = async () => {
    const t = value.trim();
    setEditing(false);
    if (!t || t === title) {
      setValue(title);
      return;
    }
    try {
      setError("");
      await onRename(t);
    } catch (err) {
      setValue(title);
      setError(err.response?.data?.message || "Could not rename the board");
    }
  };

  return (
    <div className="px-2 py-1">
      <div className="flex items-center gap-2">
        {editing ? (
          <input
            autoFocus
            value={value}
            maxLength={100}
            onChange={(e) => setValue(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.target.blur();
              if (e.key === "Escape") {
                setValue(title);
                setEditing(false);
              }
            }}
            className="flex-1 min-w-0 font-semibold text-sm rounded px-1 py-0.5 outline-none ring-2 ring-[#0079bf] bg-white"
          />
        ) : (
          <h2
            onClick={() => {
              if (!isAdmin) return;
              setValue(title);
              setEditing(true);
            }}
            className={`flex-1 min-w-0 break-words font-semibold text-sm text-gray-700 ${
              isAdmin ? "cursor-pointer" : ""
            }`}
          >
            {title}
          </h2>
        )}
        {isAdmin && !editing && (
          <>
            <button
              onClick={onMoveLeft}
              disabled={!onMoveLeft}
              className="text-gray-500 hover:text-gray-900 cursor-pointer disabled:opacity-30 disabled:cursor-default"
              aria-label="Move board left"
              title="Move board left"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={onMoveRight}
              disabled={!onMoveRight}
              className="text-gray-500 hover:text-gray-900 cursor-pointer disabled:opacity-30 disabled:cursor-default"
              aria-label="Move board right"
              title="Move board right"
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
        {isAdmin && !editing && (
          <button
            onClick={onDelete}
            className="text-gray-500 hover:text-red-600 cursor-pointer"
            aria-label="Delete board"
            title="Delete board"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}