import { useState } from "react";

export default function AddBoardForm({ onAdd }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const close = () => {
    setOpen(false);
    setTitle("");
    setError("");
  };

  const submit = async () => {
    const t = title.trim();
    if (!t || saving) return;
    setSaving(true);
    try {
      await onAdd(t);
      setTitle("");
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not add the board");
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-72 shrink-0 text-left text-sm font-semibold text-[#44546f] bg-slate-200/70 hover:bg-slate-200 rounded-xl px-3 py-2.5 cursor-pointer"
      >
        + Add another board
      </button>
    );
  }

  return (
    <div className="bg-[#ebecf0] rounded-xl w-72 shrink-0 p-2">
      <input
        autoFocus
        value={title}
        maxLength={100}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
          if (e.key === "Escape") close();
        }}
        placeholder="Enter board title..."
        className="w-full rounded-lg px-3 py-2 text-sm shadow outline-none bg-white"
      />
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
      <div className="flex items-center gap-2 mt-2">
        <button
          onClick={submit}
          disabled={saving}
          className="bg-[#0079bf] text-white text-sm px-3 py-1 rounded disabled:opacity-60 cursor-pointer"
        >
          Add board
        </button>
        <button onClick={close} className="text-sm text-gray-600 cursor-pointer">
          Cancel
        </button>
      </div>
    </div>
  );
}