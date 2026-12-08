
import { Navigate, Routes, Route } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";

import AdminDashboard from "./pages/AdminDashboard";
import ManagerDashboard from "./pages/ManagerDashboard";
import MemberDashboard from "./pages/MemberDashboard";
import Projects from "./pages/Projects";
import Tasks from "./pages/Tasks";
import Notifications from "./pages/Notifications";
import ActivityLogs from "./pages/ActivityLogs";

import Login from "./pages/Login";
import OAuthCallback from "./pages/OAuthCallback";

function App() {
  const { user } = useAuth();

  const dashboards = {
    ADMIN: <AdminDashboard />,
    PROJECT_MANAGER: <ManagerDashboard />,
    MEMBER: <MemberDashboard />,
  };

  const dashboard = dashboards[user?.role];

  return (
    <Routes>
      {/* Login page */}
      <Route
        path="/login"
        element={
          user ? <Navigate to="/" replace /> : <Login />
        }
      />

      {/* Google OAuth callback */}
      <Route
        path="/oauth/callback"
        element={<OAuthCallback />}
      />

      {/* Protected dashboard routes */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            {dashboard ? (
              <DashboardLayout>
                <Routes>
                  <Route path="/" element={dashboard} />

                  <Route
                    path="/projects"
                    element={<Projects />}
                  />

                  <Route
                    path="/tasks"
                    element={<Tasks />}
                  />

                  <Route
                    path="/notifications"
                    element={<Notifications />}
                  />

                  {/* Activity Logs */}
                  <Route
                    path="/activity-logs"
                    element={<ActivityLogs />}
                  />

                  <Route
                    path="*"
                    element={<Navigate to="/" replace />}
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
