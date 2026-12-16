import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useChat } from "../../context/chatState";
import { decideInvite, removeMember, requestInvite, setMemberRole } from "../../api/workspaces";
import AssignCards from "./AssignCards";

const ROLE_NAMES = { owner: "Owner", admin: "Admin", member: "Member" };
const LINK = "text-sm font-semibold text-[#0c66e4] cursor-pointer disabled:opacity-50";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function MemberAvatar({ name, avatarUrl, headerColor }) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className="h-8 w-8 shrink-0 rounded-full object-cover border border-slate-200"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: headerColor || "#0c66e4" }}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
    >
      {getInitials(name)}
    </span>
  );
}

export default function MembersPanel({ workspace, invites, onChange, onAssigned }) {
  const { user } = useAuth();
  const { openWith } = useChat();
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [openCards, setOpenCards] = useState(null);
  const [assigning, setAssigning] = useState(null);
  const isOwner = workspace.role === "owner";
  const isAdmin = workspace.role !== "member";
  const myId = String(user._id || user.id);

  const run = async (action) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await action();
      await onChange();
      return result;
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Try again.");
      await onChange().catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  const invite = async (e) => {
    e.preventDefault();
    const result = await run(() => requestInvite(workspace.id, email.trim()));
    if (result) {
      setNotice(result.message);
      setEmail("");
    }
  };

  const remove = (member) => {
    if (window.confirm(`Remove ${member.name} from this workspace?`)) {
      run(() => removeMember(workspace.id, member.id));
    }
  };

  return (
    <section aria-label="Members" className="mx-6 flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <form onSubmit={invite} className="flex flex-wrap gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="Friend's email"
          placeholder="Friend's email"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2"
        />
        <button disabled={busy} className="rounded-md bg-[#0c66e4] px-4 py-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-60">
          Invite
        </button>
      </form>
      {notice && <p role="status" className="text-sm text-[#44546f]">{notice}</p>}
      {error && <p role="alert" className="text-sm text-[#b42318]">{error}</p>}

      {isAdmin && invites.length > 0 && (
        <div>
          <h2 className="font-bold">Pending requests</h2>
          <ul className="divide-y divide-slate-200">
            {invites.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 py-2">
                <span className="mr-auto">
                  {i.name} <span className="text-sm text-[#44546f]">asked by {i.requester}</span>
                </span>
                <button disabled={busy} className={LINK} onClick={() => run(() => decideInvite(workspace.id, i.id, "approve"))}>
                  Approve
                </button>
                <button disabled={busy} className={LINK} onClick={() => run(() => decideInvite(workspace.id, i.id, "reject"))}>
                  Reject
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h2 className="font-bold mb-1">Members</h2>
        <ul className="divide-y divide-slate-200">
          {workspace.members.map((m) => {
            const isMe = String(m.id) === myId;
            const profileHref = isMe ? "/profile" : `/users/${m.id}`;

            return (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <Link
                  to={profileHref}
                  className="mr-auto flex items-center gap-3 group"
                >
                  <MemberAvatar
                    name={m.name}
                    avatarUrl={m.avatarUrl}
                    headerColor={m.headerColor}
                  />
                  <span>
                    <span className="font-medium text-[#172b4d] group-hover:text-[#0c66e4] group-hover:underline">
                      {m.name}
                    </span>{" "}
                    <span className="text-sm text-[#44546f]">{ROLE_NAMES[m.role]}</span>
                  </span>
                </Link>
                <button
                  type="button"
                  aria-expanded={openCards === m.id}
                  disabled={m.cardCount === 0}
                  onClick={() => setOpenCards(openCards === m.id ? null : m.id)}
                  className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold cursor-pointer disabled:cursor-default"
                >
                  {m.cardCount} {m.cardCount === 1 ? "card" : "cards"}
                </button>
                {isAdmin && (
                  <button type="button" disabled={busy} className={LINK} onClick={() => setAssigning(assigning === m.id ? null : m.id)}>
                    Assign cards
                  </button>
                )}
                {!isMe && (
                  <button type="button" className={LINK} onClick={() => openWith(m.id)}>
                    Send message
                  </button>
                )}
                {isOwner && m.role !== "owner" && (
                  <button disabled={busy} className={LINK} onClick={() => run(() => setMemberRole(workspace.id, m.id, m.role === "admin" ? "member" : "admin"))}>
                    {m.role === "admin" ? "Remove admin role" : "Make admin"}
                  </button>
                )}
                {isAdmin && !isMe && (m.role === "member" || (isOwner && m.role === "admin")) && (
                  <button disabled={busy} className={`${LINK} !text-[#b42318]`} onClick={() => remove(m)}>
                    Remove
                  </button>
                )}
                {openCards === m.id && m.cardCount > 0 && (
                  <ul className="w-full list-disc pl-14 text-sm text-[#44546f]">
                    {m.cards.map((c) => <li key={c.id}>{c.title}</li>)}
                  </ul>
                )}
                {assigning === m.id && (
                  <AssignCards
                    workspaceId={workspace.id}
                    member={m}
                    onCancel={() => setAssigning(null)}
                    onSaved={async () => {
                      setAssigning(null);
                      await onAssigned();
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}