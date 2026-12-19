
import api from "./api";

const projectService = {
  // Fetch all projects accessible to the logged-in user
  getAllProjects: async () => {
    const { data } = await api.get("/projects");
    return data;
  },

  // Fetch a project by ID
  getProjectById: async (projectId) => {
    const { data } = await api.get(
      `/projects/${projectId}`
    );

    return data;
  },

  // Create a new project
  createProject: async (projectData) => {
    const { data } = await api.post(
      "/projects",
      projectData
    );

    return data;
  },

  // Update an existing project
  updateProject: async (projectId, projectData) => {
    const { data } = await api.put(
      `/projects/${projectId}`,
      projectData
    );

    return data;
  },

  // Delete a project
  deleteProject: async (projectId) => {
    await api.delete(`/projects/${projectId}`);
  },
};

export default projectService;
