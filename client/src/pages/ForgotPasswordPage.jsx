import { useState } from "react";
import { Link } from "react-router-dom";
import { forgotPasswordRequest } from "../api/auth";
import AuthLayout, { DevLink } from "./AuthLayout";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(null); // { message, devToken }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!EMAIL_RE.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    setSubmitting(true);
    try {
      const data = await forgotPasswordRequest(email.trim());
      setSent(data);
    } catch (err) {
      setError(err.response?.data?.message || "Can't reach the server. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout heading="Check your email">
        <p className="auth-sub">
          {sent.message} The link works for 1 hour.
        </p>
        <DevLink path="/reset-password" token={sent.devToken} />
        <p className="auth-switch">
          Remembered it? <Link to="/login">Back to log in</Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      heading="Forgot your password?"
      subheading="Enter your account email and we'll send you a link to reset it."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <p className="auth-error" role="alert">{error}</p>}

        <label className="auth-field">
          <span>Email</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <button type="submit" className="auth-button" disabled={submitting}>
          {submitting ? "Sending…" : "Send reset link"}
        </button>
      </form>

      <p className="auth-switch">
        Remembered it? <Link to="/login">Back to log in</Link>
      </p>
    </AuthLayout>
  );
}
