import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

const MOCK_USER = {
  id: "mock-1",
  name: "Marwan Ashraf",
  email: "marwan@orbito.dev",
  isVerified: true,
  profile: {
    publicName: "Marwan Ashraf",
    bio: "Junior Computer & AI Engineering student building Orbito.",
    avatarUrl: "",
    headerColor: "#0c66e4",
  },
  visibility: {
    avatar: "anyone",
    fullName: "anyone",
    publicName: "anyone",
    bio: "workspace",
  },
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(MOCK_USER);

  const updateProfile = async (payload) => {
    setUser((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...payload.profile },
      visibility: { ...prev.visibility, ...payload.visibility },
    }));
  };

  const changePassword = async () => {
    // No-op while testing UI without backend
  };

  const logout = () => setUser(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading: false,
        isAuthenticated: Boolean(user),
        updateProfile,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}