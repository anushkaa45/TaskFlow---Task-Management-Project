
import api from "./api";

const dashboardService = {
  // Fetch Admin Dashboard statistics
  getAdminDashboard: async () => {
    const { data } = await api.get("/dashboard/admin");

    return data;
  },
};

export default dashboardService;
