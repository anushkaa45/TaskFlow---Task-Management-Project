import api from "./api";

const activityLogService = {
  getAllActivities: async () => {
    const response = await api.get("/activity-logs");
    return response.data;
  },

  getProjectActivities: async (projectId) => {
    const response = await api.get(`/activity-logs/project/${projectId}`);
    return response.data;
  },

  getTaskActivities: async (taskId) => {
    const response = await api.get(`/activity-logs/task/${taskId}`);
    return response.data;
  },

  // Get activities performed by a particular member
  getUserActivities: async (userId) => {
    const response = await api.get(`/activity-logs/user/${userId}`);
    return response.data;
  },
};

export default activityLogService;