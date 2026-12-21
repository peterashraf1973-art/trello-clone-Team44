import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "./AuthLayout";
import PasswordInput from "./PasswordInput";
import GoogleSignInButton from "./GoogleSignInButton";
import SignedInCard from "./SignedInCard";

// Change these to match the routes in App.jsx
const AFTER_LOGIN = "/workspaces";
const VERIFY_PAGE = "/verify-email";

export default function LoginPage() {
  const { user, loading, login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notice = location.state?.notice;
  const [form, setForm] = useState({ email: "", password: "" });
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.email.trim() || !form.password) {
      setError("Enter your email and password.");
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(form.email.trim(), form.password, remember);
      // Unverified users only see the verification screen (ACC-9)
      navigate(user.isVerified ? AFTER_LOGIN : VERIFY_PAGE, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Can't reach the server. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async (credential) => {
    setError("");
    try {
      await loginWithGoogle(credential, remember);
      navigate(AFTER_LOGIN, { replace: true }); // Google accounts are already verified
    } catch (err) {
      setError(err.response?.data?.message || "Can't reach the server. Try again.");
    }
  };

  // Saved login on this browser: show the account with a one-click "Continue as …".
  if (loading) return null;
  if (user && !submitting) {
    return (
      <AuthLayout heading="Welcome back" subheading="This browser remembers your account.">
        <SignedInCard user={user} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout heading="Log in" subheading="Welcome back. Pick up where your team left off.">
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {notice && !error && <p className="auth-success" role="status">{notice}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}

        <label className="auth-field">
          <span>Email</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            value={form.email}
            onChange={update}
            required
          />
        </label>

        <label className="auth-field">
          <span className="auth-field-row">
            Password
            <Link to="/forgot-password" className="auth-link-small">Forgot password?</Link>
          </span>
          <PasswordInput
            name="password"
            autoComplete="current-password"
            value={form.password}
            onChange={update}
            required
          />
        </label>

        <label className="auth-check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <span>Keep me signed in</span>
        </label>

        <button type="submit" className="auth-button" disabled={submitting}>
          {submitting ? "Logging in…" : "Log in"}
        </button>
      </form>

      <GoogleSignInButton onCredential={handleGoogle} text="signin_with" />

      <p className="auth-switch">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
