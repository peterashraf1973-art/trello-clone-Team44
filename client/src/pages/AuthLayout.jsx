import { Link } from "react-router-dom";
import "./Auth.css";

// Until the server sends real emails it returns the token in development.
// This shows the link that would have been emailed.
export function DevLink({ path, token }) {
  if (!token) return null;
  const href = `${path}?token=${token}`;
  return (
    <p className="auth-dev-note">
      Dev only (no email service yet): <Link to={href}>open the emailed link</Link>
    </p>
  );
}

// Decorative mini board shown beside the login and register forms.
// Hidden on small screens.
const columns = [
  { title: "To Do", cards: ["Plan sprint", "Write API docs"] },
  { title: "Doing", cards: ["Login page"] },
  { title: "Done", cards: ["Set up MongoDB", "Project repo"] },
];

export default function AuthLayout({ heading, subheading, children }) {
  return (
    <div className="auth-page">
      <aside className="auth-board" aria-hidden="true">
        <p className="auth-brand">Your Space to get things done</p>
        <div className="auth-columns">
          {columns.map((col) => (
            <div className="auth-column" key={col.title}>
              <p className="auth-column-title">{col.title}</p>
              {col.cards.map((c) => (
                <div className="auth-mini-card" key={c}>{c}</div>
              ))}
            </div>
          ))}
        </div>
        <p className="auth-tagline">Workspaces, boards and cards for your team.</p>
      </aside>

      <main className="auth-main">
        <div className="auth-form-wrap">
          <h1 className="auth-heading">{heading}</h1>
          {subheading && <p className="auth-sub">{subheading}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}