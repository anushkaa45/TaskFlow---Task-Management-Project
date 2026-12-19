
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({
  children,
  allowedRoles,
}) {
  const { user, loading } = useAuth();

  // Wait until authentication is verified
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div
            className="mx-auto h-10 w-10 animate-spin rounded-full
            border-4 border-blue-100 border-t-blue-600"
          />

          <h2 className="mt-4 text-lg font-bold text-slate-800">
            TaskFlow
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Verifying your session...
          </p>
        </div>
      </div>
    );
  }

  // Check authentication
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Check role permissions
  if (
    allowedRoles &&
    !allowedRoles.includes(user.role)
  ) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Allow authorized access
  return children;
}
