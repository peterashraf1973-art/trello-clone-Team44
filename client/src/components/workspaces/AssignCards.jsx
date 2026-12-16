import { useEffect, useState } from "react";
import { listAssignableCards, setMemberCards } from "../../api/workspaces";

// Admin picker: the workspace's cards grouped by board. Tick the cards this member holds.
export default function AssignCards({ workspaceId, member, onSaved, onCancel }) {
  const [boards, setBoards] = useState(null);
  const [picked, setPicked] = useState(new Set());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    listAssignableCards(workspaceId)
      .then((data) => {
        setBoards(data);
        const mine = data.flatMap((b) => b.cards).filter((c) => c.assignees.includes(member.id));
        setPicked(new Set(mine.map((c) => c.id)));
      })
      .catch(() => setError("Couldn't load the cards. Try again."));
  }, [workspaceId, member.id]);

  const toggle = (id) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await setMemberCards(workspaceId, member.id, [...picked]);
      await onSaved();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't save. Try again.");
      setSaving(false);
    }
  };

  return (
    <div className="mt-2 w-full rounded-md border border-slate-200 bg-slate-50 p-3">
      <p className="mb-2 text-sm font-semibold">Cards for {member.name}</p>
      {!boards && !error && <p className="text-sm">Loading...</p>}
      {boards && boards.every((b) => b.cards.length === 0) && (
        <p className="text-sm text-[#44546f]">There are no cards yet.</p>
      )}
      {boards?.filter((b) => b.cards.length > 0).map((b) => (
        <fieldset key={b.id} className="mb-2">
          <legend className="text-xs font-bold uppercase text-[#44546f]">{b.title}</legend>
          {b.cards.map((c) => (
            <label key={c.id} className="flex items-center gap-2 py-0.5 text-sm">
              <input type="checkbox" checked={picked.has(c.id)} onChange={() => toggle(c.id)} />
              {c.title}
            </label>
          ))}
        </fieldset>
      ))}
      {error && <p role="alert" className="text-sm text-[#b42318]">{error}</p>}
      <div className="mt-2 flex gap-3">
        <button disabled={!boards || saving} onClick={save} className="rounded-md bg-[#0c66e4] px-3 py-1.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-60">
          Save
        </button>
        <button onClick={onCancel} className="text-sm cursor-pointer">Cancel</button>
      </div>
    </div>
  );
}