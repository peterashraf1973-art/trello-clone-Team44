import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  changeAccountPassword,
  getCurrentUser,
  googleLoginRequest,
  loginRequest,
  registerRequest,
  updateProfileAndVisibility,
} from "../api/auth";
import { clearToken, getToken, saveToken } from "../api/authToken";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Only "loading" if there is a saved token to check on first render.
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  // remember: true → stays after the browser closes; false → this browser session only;
  // undefined → keep the current choice (used after a password change refreshes the token).
  const setSessionToken = useCallback((token, remember) => {
    if (token) saveToken(token, remember);
    else clearToken();
  }, []);

  const logout = useCallback(() => {
    setSessionToken(null);
    setUser(null);
  }, [setSessionToken]);

  const refreshUser = useCallback(async () => {
    const current = await getCurrentUser();
    setUser(current);
    return current;
  }, []);

  // Restore the session from a saved token.
  useEffect(() => {
    if (!getToken()) return;
    getCurrentUser()
      .then((current) => setUser(current))
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [logout]);

  // The axios interceptor fires this on any 401 (expired token, password changed elsewhere…).
  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener("auth:unauthorized", onUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", onUnauthorized);
  }, []);

  const login = async (email, password, remember = true) => {
    const data = await loginRequest({ email, password, remember });
    setSessionToken(data.token, remember);
    setUser(data.user);
    return data.user;
  };

  const loginWithGoogle = async (credential, remember = true) => {
    const data = await googleLoginRequest(credential, remember);
    setSessionToken(data.token, remember);
    setUser(data.user);
    return data.user;
  };

  // Returns the whole response so the page can read devToken in development.
  const register = async (name, email, password) => {
    const data = await registerRequest({ name, email, password });
    setSessionToken(data.token, true);
    setUser(data.user);
    return data;
  };

  const updateProfile = async (payload) => {
    const data = await updateProfileAndVisibility(payload);
    setUser(data.user);
    return data;
  };

  const changePassword = async (currentPassword, newPassword) => {
    const data = await changeAccountPassword({ currentPassword, newPassword });
    if (data.token) setSessionToken(data.token);
    if (data.user) setUser(data.user);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        isAuthenticated: Boolean(user),
        login,
        loginWithGoogle,
        register,
        logout,
        refreshUser,
        setSessionToken,
        updateProfile,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Hook lives next to its provider on purpose; fast refresh still works for AuthProvider.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
