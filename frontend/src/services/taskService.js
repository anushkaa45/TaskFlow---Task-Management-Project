
import api from "./api";

const taskService = {
  // Fetch all tasks
  getAllTasks: async () => {
    const { data } = await api.get("/tasks");
    return data;
  },

  // Fetch task by ID
  getTaskById: async (id) => {
    const { data } = await api.get(`/tasks/${id}`);
    return data;
  },

  // Fetch tasks belonging to a project
  getTasksByProject: async (projectId) => {
    const { data } = await api.get(
      `/tasks/project/${projectId}`
    );

    return data;
  },

  // Fetch tasks assigned to a user
  getTasksByUser: async (userId) => {
    const { data } = await api.get(
      `/tasks/user/${userId}`
    );

    return data;
  },

  // Create a new task
  createTask: async (taskData) => {
    const { data } = await api.post(
      "/tasks",
      taskData
    );

    return data;
  },

  // Update an existing task
  updateTask: async (id, taskData) => {
    const { data } = await api.put(
      `/tasks/${id}`,
      taskData
    );

    return data;
  },

  // Delete a task
  deleteTask: async (id) => {
    await api.delete(`/tasks/${id}`);
  },
};

export default taskService;
