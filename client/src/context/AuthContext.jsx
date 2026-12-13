import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  changeAccountPassword,
  getCurrentUser,
  loginRequest,
  registerRequest,
  updateProfileAndVisibility,
} from "../api/auth";

const TOKEN_KEY = "auth_token";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Only "loading" if there is a saved token to check on first render.
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const setSessionToken = useCallback((token) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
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
    if (!localStorage.getItem(TOKEN_KEY)) return;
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

  const login = async (email, password) => {
    const data = await loginRequest({ email, password });
    setSessionToken(data.token);
    setUser(data.user);
    return data.user;
  };

  // Returns the whole response so the page can read devToken in development.
  const register = async (name, email, password) => {
    const data = await registerRequest({ name, email, password });
    setSessionToken(data.token);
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
