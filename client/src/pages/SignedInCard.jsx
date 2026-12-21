import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function initials(name = "") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "?";
}

// Shown on the login/register pages when this browser already has a saved login:
// one click to continue, or sign out and use a different account.
export default function SignedInCard({ user }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const displayName = user.profile?.publicName || user.name;
  const avatar = user.profile?.avatarUrl;

  const goIn = () => navigate(user.isVerified ? "/workspaces" : "/verify-email", { replace: true });

  return (
    <div className="auth-saved">
      <div className="auth-saved-account">
        {avatar ? (
          <img className="auth-saved-avatar" src={avatar} alt="" referrerPolicy="no-referrer" />
        ) : (
          <span className="auth-saved-avatar auth-saved-initials" aria-hidden="true">
            {initials(displayName)}
          </span>
        )}
        <span className="auth-saved-text">
          <strong>{displayName}</strong>
          <span>{user.email}</span>
        </span>
      </div>

      <button type="button" className="auth-button" onClick={goIn}>
        Continue as {displayName}
      </button>

      <p className="auth-switch">
        Not you?{" "}
        <button type="button" className="auth-link-button" onClick={logout}>
          Use another account
        </button>
      </p>
    </div>
  );
}
