import api from "./api";

const getAdminDashboard = async () => {
  const response = await api.get("/dashboard/admin");
  return response.data;
};

const dashboardService = {
  getAdminDashboard,
};

export default dashboardService;