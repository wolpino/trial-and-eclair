import { Link, Outlet } from "react-router-dom";

/**
 * Pages outside the kitchen: the front page, sign in and sign up, the public
 * recipe and cookbook pages, and not found. Signed-in views live in
 * KitchenPage (decision 005).
 */
export function AppLayout() {
  return (
    <div className="app-shell">
      <div className="app-public">
        <div className="app-public-brand">
          <Link className="app-brand" to="/">
            Trial and Eclair
          </Link>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
