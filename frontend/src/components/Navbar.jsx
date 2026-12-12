import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "./ui";

export default function Navbar() {
  const { user, loading, logout } = useAuth();

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
        <Link
          to="/"
          className="shrink-0 text-base font-bold tracking-tight text-emerald-700 sm:text-lg"
        >
          LabourConnect
        </Link>

        <nav className="flex min-w-0 items-center gap-2 sm:gap-3">
          {loading ? null : user ? (
            <>
              {user.role === "worker" && (
                <>
                  <Link
                    to="/worker/jobs"
                    className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 sm:px-2.5 sm:py-1.5 sm:text-sm"
                  >
                    <span className="sm:hidden">Jobs</span>
                    <span className="hidden sm:inline">Incoming jobs</span>
                  </Link>
                  <Link
                    to="/worker/profile"
                    className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 sm:px-2.5 sm:py-1.5 sm:text-sm"
                  >
                    <span className="sm:hidden">Profile</span>
                    <span className="hidden sm:inline">My profile</span>
                  </Link>
                </>
              )}
              {user.role === "customer" && (
                <Link
                  to="/my-bookings"
                  className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 sm:px-2.5 sm:py-1.5 sm:text-sm"
                >
                  My bookings
                </Link>
              )}
              <span className="max-w-[70px] truncate text-sm font-medium text-gray-800 sm:max-w-[180px]">
                {user.name}
              </span>
              <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium capitalize text-emerald-700 ring-1 ring-emerald-200">
                {user.role}
              </span>
              <Button
                variant="secondary"
                onClick={logout}
                className="shrink-0 px-2.5 py-1.5 text-xs sm:px-3 sm:text-sm"
              >
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

