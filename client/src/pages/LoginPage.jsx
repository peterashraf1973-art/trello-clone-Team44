import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "./AuthLayout";

// Change these to match the routes in App.jsx
const AFTER_LOGIN = "/workspaces";
const VERIFY_PAGE = "/verify-email";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notice = location.state?.notice;
  const [form, setForm] = useState({ email: "", password: "" });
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
      const user = await login(form.email.trim(), form.password);
      // Unverified users only see the verification screen (ACC-9)
      navigate(user.isVerified ? AFTER_LOGIN : VERIFY_PAGE, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Can't reach the server. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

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
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={form.password}
            onChange={update}
            required
          />
        </label>

        <button type="submit" className="auth-button" disabled={submitting}>
          {submitting ? "Logging in…" : "Log in"}
        </button>
      </form>

      <p className="auth-switch">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
