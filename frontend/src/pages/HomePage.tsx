import { Navigate } from "react-router-dom";

import { defaultRouteForUser } from "../auth/access";
import { useAuth } from "../auth/AuthContext";
import { usePhoneLayout } from "../lib/usePhoneLayout";
import { LoginPage } from "./LoginPage";

/** `/`: signed out, the front page (today's sign-in until #210); signed in, home. */
export function HomePage() {
  const { user, loading } = useAuth();
  const phone = usePhoneLayout({ sideways: true });

  if (loading) {
    return <p className="status-message">Loading…</p>;
  }

  if (!user) {
    return <LoginPage />;
  }

  return <Navigate to={defaultRouteForUser(user, phone)} replace />;
}
