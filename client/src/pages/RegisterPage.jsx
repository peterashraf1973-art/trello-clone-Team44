import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout, { DevLink } from "./AuthLayout";
import PasswordInput from "./PasswordInput";
import GoogleSignInButton from "./GoogleSignInButton";
import SignedInCard from "./SignedInCard";
import { passwordStrength, STRENGTH_TEXT } from "./passwordStrength";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate({ name, email, password, confirm }) {
  const errors = {};
  if (name.trim().length < 2) errors.name = "Enter at least 2 characters.";
  if (!EMAIL_RE.test(email.trim())) errors.email = "Enter a valid email address.";
  if (password.length < 8) errors.password = "Use at least 8 characters.";
  if (confirm !== password) errors.confirm = "Passwords don't match.";
  return errors;
}

export default function RegisterPage() {
  const { user, loading, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [devToken, setDevToken] = useState("");

  const update = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: undefined });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const data = await register(form.name.trim(), form.email.trim(), form.password);
      setDevToken(data.devToken || "");
      setRegisteredEmail(data.user.email);
    } catch (err) {
      const message = err.response?.data?.message || "Can't reach the server. Try again.";
      if (err.response?.status === 409) setErrors({ email: message });
      else setServerError(message);
    } finally {
      setSubmitting(false);
    }
  };

  // "Check your email" screen right after registering (ACC-8)
  // Already signed in (saved login): show the account with "Continue as …" / "Use another account".
  // Not while submitting/after registering, so the "Check your email" screen still shows.
  if (loading) return null;
  if (user && !submitting && !registeredEmail) {
    return (
      <AuthLayout heading="You're already signed in" subheading="Continue, or sign out to create a new account.">
        <SignedInCard user={user} />
      </AuthLayout>
    );
  }

  if (registeredEmail) {
    return (
      <AuthLayout heading="Check your email">
        <p className="auth-sub">
          We sent a verification link to <strong>{registeredEmail}</strong>. Open it to start
          using your account. The link works for 24 hours.
        </p>
        <DevLink path="/verify-email" token={devToken} />
        <p className="auth-switch">
          Didn't get it? <Link to="/verify-email">Send a new link</Link>
        </p>
      </AuthLayout>
    );
  }

  const handleGoogle = async (credential) => {
    setServerError("");
    try {
      await loginWithGoogle(credential, true);
      navigate("/workspaces", { replace: true }); // Google accounts are already verified
    } catch (err) {
      setServerError(err.response?.data?.message || "Can't reach the server. Try again.");
    }
  };

  const field = (name, label, type, autoComplete, hint) => {
    const InputTag = type === "password" ? PasswordInput : "input";
    const strength = name === "password" ? passwordStrength(form.password) : null;
    return (
    <label className="auth-field">
      <span>{label}</span>
      <InputTag
        type={type}
        name={name}
        autoComplete={autoComplete}
        value={form[name]}
        onChange={update}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={`${name}-msg`}
      />
      <small
        id={`${name}-msg`}
        className={
          errors[name]
            ? "auth-field-error"
            : strength
              ? `auth-hint auth-strength auth-strength-${strength}`
              : "auth-hint"
        }
        aria-live={name === "password" ? "polite" : undefined}
      >
        {errors[name] || (strength ? STRENGTH_TEXT[strength] : hint || "")}
      </small>
    </label>
    );
  };

  return (
    <AuthLayout heading="Create your account" subheading="You'll confirm your email before your first workspace.">
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {serverError && <p className="auth-error" role="alert">{serverError}</p>}
        {field("name", "Name", "text", "name")}
        {field("email", "Email", "email", "email")}
        {field("password", "Password", "password", "new-password", "At least 8 characters.")}
        {field("confirm", "Confirm password", "password", "new-password")}

        <button type="submit" className="auth-button" disabled={submitting}>
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <GoogleSignInButton onCredential={handleGoogle} text="signup_with" />

      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}
