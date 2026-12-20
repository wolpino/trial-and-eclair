import { Navigate, Outlet, useLocation } from "react-router-dom";

import { defaultRouteForUser } from "../auth/access";
import { useAuth } from "../auth/AuthContext";
import { usePhoneLayout } from "../lib/usePhoneLayout";

export function GuestRoute() {
  const { user, loading } = useAuth();
  const phone = usePhoneLayout({ sideways: true });
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: string } | null)?.from ??
    (user ? defaultRouteForUser(user, phone) : "/");

  if (loading) {
    return <p className="status-message">Checking session…</p>;
  }

  // Guests may sign in or sign up; signing up keeps their cards.
  if (user && !user.is_guest) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}
