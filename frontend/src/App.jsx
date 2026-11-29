
import { Navigate } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";

import AdminDashboard from "./pages/AdminDashboard";
import ManagerDashboard from "./pages/ManagerDashboard";
import MemberDashboard from "./pages/MemberDashboard";

function App() {
  const { user } = useAuth();

  const dashboards = {
    ADMIN: <AdminDashboard />,
    PROJECT_MANAGER: <ManagerDashboard />,
    MEMBER: <MemberDashboard />,
  };

  const dashboard = dashboards[user?.role];

  return (
    <ProtectedRoute>
      {dashboard ? (
        <DashboardLayout>{dashboard}</DashboardLayout>
      ) : (
        <Navigate to="/unauthorized" replace />
      )}
    </ProtectedRoute>
  );
}

export default App;
