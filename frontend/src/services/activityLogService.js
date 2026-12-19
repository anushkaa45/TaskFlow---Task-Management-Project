
import api from "./api";

const activityLogService = {
  // Fetch all workspace activities
  getAllActivities: async () => {
    const { data } = await api.get("/activity-logs");
    return data;
  },

  // Fetch activities related to a project
  getProjectActivities: async (projectId) => {
    const { data } = await api.get(
      `/activity-logs/project/${projectId}`
    );

    return data;
  },

  // Fetch activities related to a task
  getTaskActivities: async (taskId) => {
    const { data } = await api.get(
      `/activity-logs/task/${taskId}`
    );

    return data;
  },

  // Fetch activities performed by a particular user
  getUserActivities: async (userId) => {
    const { data } = await api.get(
      `/activity-logs/user/${userId}`
    );

    return data;
  },
};

export default activityLogService;
