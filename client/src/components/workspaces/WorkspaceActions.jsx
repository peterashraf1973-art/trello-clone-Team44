import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { deleteWorkspace, getDeleteInfo, leaveWorkspace } from "../../api/workspaces";

const PRIMARY = "rounded-md px-4 py-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-60";
const errorText = (err) => err.response?.data?.message || "Something went wrong. Try again.";

function Dialog({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <div role="dialog" aria-modal="true" aria-label={title} className="flex w-full max-w-md flex-col gap-4 rounded-lg bg-white p-6 shadow-xl">
        <h2 className="text-lg font-bold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function LeaveDialog({ workspace, onClose }) {
  const navigate = useNavigate();
  const { removeWorkspace } = useOutletContext();
  const admins = workspace.members.filter((m) => m.role === "admin");
  const isOwner = workspace.role === "owner";
  const [successor, setSuccessor] = useState(admins[0]?.id || "");
  const [confirming, setConfirming] = useState(!isOwner);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const leave = async () => {
    setBusy(true);
    setError("");
    try {
      await leaveWorkspace(workspace.id, isOwner ? successor : undefined);
      removeWorkspace(workspace.id);
      navigate("/workspaces");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  if (isOwner && admins.length === 0) {
    return (
      <Dialog title="Choose a new owner first" onClose={onClose}>
        <p>Make a member an admin first, then start leaving again.</p>
        <button onClick={onClose} className={`${PRIMARY} self-end bg-[#0c66e4]`}>OK</button>
      </Dialog>
    );
  }

  const successorName = admins.find((a) => a.id === successor)?.name;

  return (
    <Dialog title={`Leave ${workspace.name}?`} onClose={onClose}>
      {isOwner && !confirming && (
        <label className="flex flex-col gap-1">
            Who becomes the new owner?
          <select value={successor} onChange={(e) => setSuccessor(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2">
            {admins.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </label>
      )}
      {isOwner && confirming && <p>Are you sure? {successorName} becomes the owner and you leave.</p>}
      {!isOwner && <p>You will lose access to this workspace. Your cards and comments stay.</p>}
      {error && <p role="alert" className="text-sm text-[#b42318]">{error}</p>}
      <div className="flex justify-end gap-2">
        <button onClick={onClose} className="px-4 py-2 text-sm font-semibold cursor-pointer">Cancel</button>
        {isOwner && !confirming ? (
          <button onClick={() => setConfirming(true)} disabled={!successor} className={`${PRIMARY} bg-[#0c66e4]`}>Continue</button>
        ) : (
          <button onClick={leave} disabled={busy} className={`${PRIMARY} bg-[#b42318]`}>Leave</button>
        )}
      </div>
    </Dialog>
  );
}

function DeleteDialog({ workspace, onClose }) {
  const navigate = useNavigate();
  const { removeWorkspace } = useOutletContext();
  const [info, setInfo] = useState(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  
  useEffect(() => {
    getDeleteInfo(workspace.id)
      .then(setInfo)
      .catch((err) => setError(errorText(err)));
  }, [workspace.id]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await deleteWorkspace(workspace.id, password);
      removeWorkspace(workspace.id);
      navigate("/workspaces");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Dialog title={`Delete ${workspace.name}?`} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <p>
          {info
            ? `This permanently deletes ${info.boards} boards and ${info.cards} cards, with their labels, comments and invites. It cannot be undone.`
            : "Loading..."}
        </p>
        <label className="flex flex-col gap-1">
          Enter your password to confirm
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2"
          />
        </label>
        {error && <p role="alert" className="text-sm text-[#b42318]">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold cursor-pointer">Cancel</button>
          <button disabled={busy || !info || !password} className={`${PRIMARY} bg-[#b42318]`}>Delete workspace</button>
        </div>
      </form>
    </Dialog>
  );
}

export function LeaveAction({ workspace }) {
  const [open, setOpen] = useState(false);
  if (workspace.members.length === 1) return null;
  
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#b42318] cursor-pointer hover:bg-slate-50"
      >
        Leave
      </button>
      {open && <LeaveDialog workspace={workspace} onClose={() => setOpen(false)} />}
    </>
  );
}

export function DeleteAction({ workspace }) {
  const [open, setOpen] = useState(false);
  if (workspace.role !== "owner") return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#b42318] cursor-pointer hover:bg-slate-50"
      >
        Delete
      </button>
      {open && <DeleteDialog workspace={workspace} onClose={() => setOpen(false)} />}
    </>
  );
}