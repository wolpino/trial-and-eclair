import { useEffect, useRef } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";
import { AccountMenu, FrameNav } from "../components/FrameNav";
import { KitchenW1Scene } from "../components/kitchen/KitchenW1Scene";
import { OVER_KITCHEN, type OverKitchenState } from "../components/OpenView";
import { usePhoneLayout } from "../lib/usePhoneLayout";

/** Visitors may use the phone recipe box (starter cards, guest saves) without signing in. */
const VISITOR_PHONE_PATH = /^\/(box|recipe-box)(\/|$)/;

/**
 * The signed-in home (decision 004): the Wave 1 kitchen at `/kitchen`, with
 * every open view a child route drawn over it (decision 005).
 */
export function KitchenPage() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const phone = usePhoneLayout({ sideways: true });
  const viewOpen = location.pathname !== "/kitchen";
  const placed = useRef(false);

  // Loading a view's address directly puts the kitchen under it in history,
  // so Back closes the view instead of leaving the app. Wide screens only
  // until the phone kitchen (#201).
  useEffect(() => {
    if (placed.current || loading || !user || phone) return;
    placed.current = true;
    const overKitchen = (location.state as OverKitchenState | null)?.overKitchen;
    if (viewOpen && !overKitchen) {
      const here = location.pathname + location.search + location.hash;
      navigate("/kitchen", { replace: true });
      navigate(here, { state: OVER_KITCHEN });
    }
  }, [loading, user, phone, viewOpen, location, navigate]);

  if (loading) {
    return <p className="status-message">Checking session…</p>;
  }

  const visitorBox = !user && phone && VISITOR_PHONE_PATH.test(location.pathname);
  if (!user && !visitorBox) {
    return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  }

  // Phones keep today's full-screen pages and bottom bar until the phone kitchen (#201).
  // One shell for visitors and cooks, so becoming a guest on the first save
  // doesn't remount the box and lose the save (#56).
  if (phone && (viewOpen || visitorBox)) {
    const phoneBox = /^\/(box|recipe-box)\/?$/.test(location.pathname);
    return (
      <div className="app-shell app-shell--framed">
        <div className="app-frame">
          {user && !phoneBox ? <FrameNav /> : null}
          <div className="app-frame__body">
            <Outlet />
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="kw1-page" aria-label="Kitchen">
      <h1 className="kw1-title">Trial and Eclair</h1>
      <div className="kw1-behind" inert={viewOpen} aria-hidden={viewOpen || undefined}>
        <KitchenW1Scene />
      </div>
      {viewOpen ? null : (
        <div className="kw1-account">
          <AccountMenu />
        </div>
      )}
      <Outlet />
    </main>
  );
}
