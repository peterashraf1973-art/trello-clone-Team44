import { useState } from "react";

export default function AddCardForm({ onAdd }) {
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
      setError(err.response?.data?.message || "Could not add the card");
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-left text-sm text-gray-600 hover:bg-gray-300 rounded-lg px-2 py-1"
      >
        + Add a card
      </button>
    );
  }

  return (
    <div>
      <textarea
        autoFocus
        value={title}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
          if (e.key === "Escape") close();
        }}
        placeholder="Enter a title for this card..."
        className="w-full rounded-lg px-3 py-2 text-sm shadow outline-none resize-none"
      />
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
      <div className="flex items-center gap-2 mt-2">
        <button
          onClick={submit}
          disabled={saving}
          className="bg-[#0079bf] text-white text-sm px-3 py-1 rounded disabled:opacity-60"
        >
          Add card
        </button>
        <button onClick={close} className="text-sm text-gray-600">
          Cancel
        </button>
      </div>
    </div>
  );
}