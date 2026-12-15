import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// Password field with a show/hide button. Takes the same props as <input>.
export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false);

  return (
    <span className="auth-password">
      <input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        className="auth-password-toggle"
        onClick={() => setVisible((v) => !v)}
        // Keep the cursor in the field when clicked with the mouse; keyboard users can still Tab to it.
        onMouseDown={(e) => e.preventDefault()}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        title={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </span>
  );
}
