import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import WorkspaceShell from "../components/workspaces/WorkspaceShell";
import { useChat } from "../context/chatState";
import { getUserProfile } from "../api/auth";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function UserProfileContent({ userId }) {
  const navigate = useNavigate();
  const chat = useChat();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    getUserProfile(userId)
      .then((userData) => {
        if (!active) return;
        if (userData?.isSelf) {
          navigate("/profile", { replace: true });
          return;
        }
        setProfile(userData);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.status === 404
            ? "This user profile wasn't found."
            : "Couldn't load this profile. Try again."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, navigate]);

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10 flex flex-col gap-6">
      <div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-sm font-semibold text-[#0c66e4] hover:underline cursor-pointer"
        >
          &larr; Back
        </button>
      </div>

      {loading && <p className="text-sm text-[#44546f]">Loading profile...</p>}
      {error && <p role="alert" className="text-sm text-[#b42318]">{error}</p>}

      {profile && (
        <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div
            className="h-28 w-full"
            style={{ backgroundColor: profile.headerColor || "#0c66e4" }}
          />

          <div className="px-6 pb-6">
            <div className="-mt-12 flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.displayName}
                    className="h-24 w-24 shrink-0 rounded-full border-4 border-white bg-white object-cover shadow-sm"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    style={{ backgroundColor: profile.headerColor || "#0c66e4" }}
                    className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-white text-2xl font-bold text-white shadow-sm"
                  >
                    {getInitials(profile.displayName)}
                  </div>
                )}

                <div className="pt-14">
                  <h1 className="text-2xl font-bold text-[#172b4d]">
                    {profile.displayName}
                  </h1>
                  {profile.publicName && profile.publicName !== profile.displayName && (
                    <p className="text-sm text-[#44546f]">{profile.publicName}</p>
                  )}
                </div>
              </div>

              {chat?.openWith && (
                <div className="pt-14">
                  <button
                    type="button"
                    onClick={() => chat.openWith(profile.id)}
                    className="rounded-md bg-[#0c66e4] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0055cc] cursor-pointer"
                  >
                    Send message
                  </button>
                </div>
              )}
            </div>

            <section className="mt-6 border-t border-slate-100 pt-5">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-[#44546f]">
                Bio
              </h2>
              {profile.bio === null ? (
                <p className="mt-2 text-sm italic text-[#44546f]">
                  This user has restricted who can view their bio.
                </p>
              ) : profile.bio ? (
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#172b4d]">
                  {profile.bio}
                </p>
              ) : (
                <p className="mt-2 text-sm text-[#44546f]">No bio added yet.</p>
              )}
            </section>

            {profile.sharedWorkspaces?.length > 0 && (
              <section className="mt-6 border-t border-slate-100 pt-5">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#44546f]">
                  Shared workspaces
                </h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {profile.sharedWorkspaces.map((ws) => (
                    <Link
                      key={ws.id}
                      to={`/workspaces/${ws.id}`}
                      className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-[#172b4d] hover:border-[#0c66e4] hover:text-[#0c66e4]"
                    >
                      {ws.name}
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        </article>
      )}
    </main>
  );
}

export default function UserProfilePage() {
  const { userId } = useParams();
  return (
    <WorkspaceShell>
      <UserProfileContent key={userId} userId={userId} />
    </WorkspaceShell>
  );
}