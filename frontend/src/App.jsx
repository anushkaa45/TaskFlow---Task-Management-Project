import { Navigate, Routes, Route } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";

import LandingPage from "./pages/LandingPage";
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

import Login from "./pages/Login";
import Register from "./pages/Register";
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
      {/* Public landing page */}
      <Route path="/" element={<LandingPage />} />

      {/* Login */}
      <Route
        path="/login"
        element={user ? <Navigate to="/dashboard" replace /> : <Login />}
      />

      {/* Registration */}
      <Route
        path="/register"
        element={user ? <Navigate to="/dashboard" replace /> : <Register />}
      />

      {/* Google OAuth callback */}
      <Route path="/oauth/callback" element={<OAuthCallback />} />

      {/* Protected application */}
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
                  <Route path="/notifications" element={<Notifications />} />
                  <Route path="/activity-logs" element={<ActivityLogs />} />
                  <Route path="/calendar" element={<Calendar />} />
                  <Route path="/settings" element={<SettingsPage />} />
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
