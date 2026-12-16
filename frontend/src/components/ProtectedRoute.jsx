
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  // Show loading screen while checking authentication
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4 rounded-xl bg-white px-10 py-8 shadow-sm border border-slate-200">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-sky-100 border-t-sky-600" />

          <div className="text-center">
            <h2 className="text-base font-semibold text-slate-800">
              TaskFlow
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Loading your workspace...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Redirect if user is not logged in
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Redirect if user does not have the required role
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Allow access
  return children;
}
