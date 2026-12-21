import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import LandingPage from "./LandingPage";

// "/" works like YouTube: a browser with a saved login goes straight into the app;
// everyone else sees the landing page (whose buttons open /login and /register).
export default function HomeRoute() {
  const { user, loading } = useAuth();

  if (loading) return null; // checking the saved login
  if (user) return <Navigate to={user.isVerified ? "/workspaces" : "/verify-email"} replace />;
  return <LandingPage />;
}
