import { useState } from "react";

// One-field form, used to create and to rename a workspace.
export default function NameForm({ initial = "", action, onSubmit }) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError("Enter a workspace name.");
    setSaving(true);
    setError("");
    try {
      await onSubmit(name.trim());
      setName(initial);
    } catch (err) {
      setError(err.response?.data?.message || "Can't reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  };

   return (
    <form onSubmit={submit} className="flex flex-wrap gap-2 items-center">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={100}
        aria-label="Workspace name"
        placeholder="Workspace name"
        className="min-w-0 max-w-full border border-slate-300 rounded-lg bg-white text-[#172b4d] px-3 py-2"
      />
      <button
        disabled={saving}
        className="rounded-md bg-[#0c66e4] hover:bg-[#0055cc] text-white text-sm font-semibold px-4 py-2.5 cursor-pointer disabled:opacity-60"
      >
        {action}
      </button>
      {error && <p role="alert" className="w-full text-sm text-[#b42318]">{error}</p>}
    </form>
  );
}