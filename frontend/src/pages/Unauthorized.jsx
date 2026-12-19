
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Unauthorized() {
  const { user } = useAuth();

  const dashboardPath =
    user?.role === "ADMIN"
      ? "/admin-dashboard"
      : user?.role === "PROJECT_MANAGER"
      ? "/manager-dashboard"
      : "/member-dashboard";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">

        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-sky-50">
          <svg
            className="h-10 w-10 text-sky-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
              d="M12 9v3m0 4h.01M10.3 3.86 2.9 16.5A2 2 0 0 0 4.63 19.5h14.74a2 2 0 0 0 1.73-3L13.7 3.86a2 2 0 0 0-3.4 0Z"
            />
          </svg>
        </div>

        <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-sky-600">
          Access Restricted
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-800">
          403 - Unauthorized
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          You don't have permission to access this page.
          Please contact your administrator if you believe this is a mistake.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            to={dashboardPath}
            className="rounded-lg bg-sky-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-sky-700"
          >
            Back to Dashboard
          </Link>

          <Link
            to="/login"
            className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Login Again
          </Link>
        </div>

        <p className="mt-8 text-xs text-slate-400">
          TaskFlow · Project Management Workspace
        </p>
      </div>
    </div>
  );
}
