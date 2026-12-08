
import api from "./api";

const activityLogService = {
  // Get all activities accessible to the logged-in user
  getAllActivities: async () => {
    const response = await api.get("/activity-logs");
    return response.data;
  },

  // Get activities for a particular project
  getProjectActivities: async (projectId) => {
    const response = await api.get(
      `/activity-logs/project/${projectId}`
    );
    return response.data;
  },

  // Get activities for a particular task
  getTaskActivities: async (taskId) => {
    const response = await api.get(
      `/activity-logs/task/${taskId}`
    );
    return response.data;
  },
};

export default activityLogService;
