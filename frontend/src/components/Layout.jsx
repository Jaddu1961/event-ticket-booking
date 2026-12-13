import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navLink = ({ isActive }) =>
  `rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
    isActive ? "bg-ink text-white" : "text-ink hover:bg-ink/8"
  }`;

/** App chrome: top bar with navigation, then the current page. */
export default function Layout() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <Link to="/" className="font-display text-2xl font-bold tracking-tight text-brand">
            Doorlist
          </Link>

          {isAuthenticated ? (
            <>
              <nav aria-label="Main" className="flex flex-1 flex-wrap items-center gap-1">
                <NavLink to="/" end className={navLink}>
                  Events
                </NavLink>
                <NavLink to="/bookings" className={navLink}>
                  My bookings
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin/events" className={navLink}>
                    Manage events
                  </NavLink>
                )}
              </nav>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-muted">{user.username}</span>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-full border border-line px-4 py-1.5 text-sm font-semibold hover:border-ink"
                >
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <nav aria-label="Account" className="ml-auto flex items-center gap-2">
              <Link to="/login" className="rounded-full px-4 py-1.5 text-sm font-semibold hover:bg-ink/8">
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-brand px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-deep"
              >
                Sign up
              </Link>
            </nav>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Outlet />
      </main>
    </div>
  );
}
