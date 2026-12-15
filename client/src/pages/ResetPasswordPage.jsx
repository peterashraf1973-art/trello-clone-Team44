import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { resetPasswordRequest } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "./AuthLayout";
import PasswordInput from "./PasswordInput";
import { passwordStrength, STRENGTH_TEXT } from "./passwordStrength";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const strength = passwordStrength(form.password);

  if (!token) {
    return (
      <AuthLayout heading="Reset link missing">
        <p className="auth-sub">This page needs the link from your reset email.</p>
        <p className="auth-switch">
          <Link to="/forgot-password">Request a new reset link</Link>
        </p>
      </AuthLayout>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords don't match.");
      return;
    }
    setSubmitting(true);
    try {
      const data = await resetPasswordRequest(token, form.password);
      // The server signed out every session, including this browser's.
      logout();
      navigate("/login", { replace: true, state: { notice: data.message } });
    } catch (err) {
      setError(err.response?.data?.message || "Can't reach the server. Try again.");
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout heading="Choose a new password" subheading="You'll be signed out everywhere else.">
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <p className="auth-error" role="alert">{error}</p>}

        <label className="auth-field">
          <span>New password</span>
          <PasswordInput
            name="password"
            autoComplete="new-password"
            value={form.password}
            onChange={update}
            required
          />
          <small
            className={strength ? `auth-hint auth-strength auth-strength-${strength}` : "auth-hint"}
            aria-live="polite"
          >
            {strength ? STRENGTH_TEXT[strength] : "At least 8 characters."}
          </small>
        </label>

        <label className="auth-field">
          <span>Confirm new password</span>
          <PasswordInput
            name="confirm"
            autoComplete="new-password"
            value={form.confirm}
            onChange={update}
            required
          />
        </label>

        <button type="submit" className="auth-button" disabled={submitting}>
          {submitting ? "Saving…" : "Reset password"}
        </button>
      </form>

      <p className="auth-switch">
        Link expired? <Link to="/forgot-password">Request a new one</Link>
      </p>
    </AuthLayout>
  );
}
