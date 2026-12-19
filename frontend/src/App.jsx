
import { Navigate, Route, Routes } from "react-router-dom";

import { useAuth } from "./context/AuthContext";

import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";

import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import OAuthCallback from "./pages/OAuthCallback";
import Unauthorized from "./pages/Unauthorized";

import AdminDashboard from "./pages/AdminDashboard";
import ManagerDashboard from "./pages/ManagerDashboard";
import MemberDashboard from "./pages/MemberDashboard";

import Projects from "./pages/Projects";
import Tasks from "./pages/Tasks";
import Team from "./pages/Team";
import Notifications from "./pages/Notifications";
import ActivityLogs from "./pages/ActivityLogs";
import Calendar from "./pages/Calendar";
import SettingsPage from "./pages/Settings";

function App() {
  const { user, loading } = useAuth();

  const dashboardByRole = {
    ADMIN: <AdminDashboard />,
    PROJECT_MANAGER: <ManagerDashboard />,
    MEMBER: <MemberDashboard />,
  };

  const dashboard = user ? dashboardByRole[user.role] : null;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

          <h2 className="mt-4 text-lg font-bold text-slate-800">
            TaskFlow
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Loading your workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />

      <Route
        path="/login"
        element={
          user ? <Navigate to="/dashboard" replace /> : <Login />
        }
      />

      <Route
        path="/register"
        element={
          user ? <Navigate to="/dashboard" replace /> : <Register />
        }
      />

      {/* Google OAuth */}
      <Route path="/oauth/callback" element={<OAuthCallback />} />

      {/* Protected application routes */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            {dashboard ? (
              <DashboardLayout>
                <Routes>
                  <Route path="/dashboard" element={dashboard} />

                  <Route path="/projects" element={<Projects />} />

                  <Route path="/tasks" element={<Tasks />} />

                  <Route path="/team" element={<Team />} />

                  <Route
                    path="/notifications"
                    element={<Notifications />}
                  />

                  <Route
                    path="/activity-logs"
                    element={<ActivityLogs />}
                  />

                  <Route path="/calendar" element={<Calendar />} />

                  <Route path="/settings" element={<SettingsPage />} />

                  <Route
                    path="/unauthorized"
                    element={<Unauthorized />}
                  />

                  <Route
                    path="*"
                    element={<Navigate to="/dashboard" replace />}
                  />
                </Routes>
              </DashboardLayout>
            ) : (
              <Navigate to="/login" replace />
            )}
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;
