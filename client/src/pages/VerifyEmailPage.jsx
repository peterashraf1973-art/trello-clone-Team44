import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { resendVerificationRequest, verifyEmailRequest } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import AuthLayout, { DevLink } from "./AuthLayout";

const AFTER_VERIFY = "/workspaces";

// Two jobs:
//  - /verify-email?token=…  → confirms the email from the link
//  - /verify-email          → "verify your email" screen for logged-in, unverified users (ACC-9)
export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  return token ? <ConfirmToken token={token} /> : <PendingVerification />;
}

function ConfirmToken({ token }) {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState("working"); // working | done | error
  const [message, setMessage] = useState("");
  const sent = useRef(false); // StrictMode runs effects twice; the token is single-use

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    verifyEmailRequest(token)
      .then((data) => {
        setStatus("done");
        setMessage(data.message);
      })
      .catch((err) => {
        setStatus("error");
        setMessage(err.response?.data?.message || "Can't reach the server. Try again.");
      });
  }, [token]);

  // If this browser is logged in as the same account, mark it verified locally too.
  useEffect(() => {
    if (status === "done" && user && !user.isVerified) setUser({ ...user, isVerified: true });
  }, [status, user, setUser]);

  if (status === "working") {
    return (
      <AuthLayout heading="Verifying your email…">
        <p className="auth-sub">One moment.</p>
      </AuthLayout>
    );
  }

  if (status === "error") {
    return (
      <AuthLayout heading="Couldn't verify your email">
        <p className="auth-error" role="alert">{message}</p>
        <p className="auth-switch">
          {user ? <Link to="/verify-email">Send a new link</Link> : <Link to="/login">Log in to get a new link</Link>}
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout heading="Email verified">
      <p className="auth-success" role="status">Your email is confirmed. You're all set.</p>
      <button
        type="button"
        className="auth-button"
        style={{ marginTop: "1rem" }}
        onClick={() => navigate(user ? AFTER_VERIFY : "/login", { replace: true })}
      >
        {user ? "Continue" : "Log in"}
      </button>
    </AuthLayout>
  );
}

function PendingVerification() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [result, setResult] = useState(null); // { ok, message, devToken }
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) navigate("/login", { replace: true });
    else if (user.isVerified) navigate(AFTER_VERIFY, { replace: true });
  }, [loading, user, navigate]);

  if (loading || !user) return null;

  const resend = async () => {
    setSending(true);
    setResult(null);
    try {
      const data = await resendVerificationRequest();
      setResult({ ok: true, message: data.message, devToken: data.devToken });
    } catch (err) {
      setResult({ ok: false, message: err.response?.data?.message || "Can't reach the server. Try again." });
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthLayout heading="Verify your email">
      <p className="auth-sub">
        We sent a verification link to <strong>{user.email}</strong>. Open it to start using your
        account.
      </p>
      {result && (
        <p className={result.ok ? "auth-success" : "auth-error"} role="status">
          {result.message}
        </p>
      )}
      <DevLink path="/verify-email" token={result?.devToken} />
      <button
        type="button"
        className="auth-button"
        style={{ marginTop: "1rem" }}
        onClick={resend}
        disabled={sending}
      >
        {sending ? "Sending…" : "Send a new link"}
      </button>
      <p className="auth-switch">
        Wrong account?{" "}
        <Link to="/login" onClick={logout}>
          Log in with a different email
        </Link>
      </p>
    </AuthLayout>
  );
}
