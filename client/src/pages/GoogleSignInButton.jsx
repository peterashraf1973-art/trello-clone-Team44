import { useEffect, useRef, useState } from "react";
import { getGoogleClientId } from "../api/auth";

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";
let scriptPromise = null;

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SCRIPT_SRC;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => {
        scriptPromise = null;
        reject(new Error("Couldn't load Google sign-in"));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

// Google's official "Sign in with Google" button. Renders nothing until the server reports a
// Google client ID, so it stays hidden on machines where Google sign-in isn't configured.
// onCredential receives the ID token; the page sends it to the server.
export default function GoogleSignInButton({ onCredential, text = "signin_with" }) {
  const box = useRef(null);
  const callback = useRef(onCredential);
  const [clientId, setClientId] = useState("");

  useEffect(() => {
    callback.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    let cancelled = false;
    getGoogleClientId()
      .then((id) => !cancelled && setClientId(id || ""))
      .catch(() => {}); // server unreachable → no button
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!clientId || !box.current) return;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !box.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => callback.current(response.credential),
        });
        window.google.accounts.id.renderButton(box.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text,
          shape: "rectangular",
          logo_alignment: "center",
          locale: "en", // match the rest of the app instead of the browser's language
          width: box.current.offsetWidth || 380,
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [clientId, text]);

  if (!clientId) return null;

  return (
    <>
      <div className="auth-divider" role="separator">
        <span>or</span>
      </div>
      <div ref={box} className="auth-google" />
    </>
  );
}
