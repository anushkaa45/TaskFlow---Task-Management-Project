
import api from "./api";

const projectMemberService = {
  // Get all members of a project
  getProjectMembers: async (projectId) => {
    const response = await api.get(
      `/projects/${projectId}/members`
    );
    return response.data;
  },

  // Add a user to a project
  addMember: async (projectId, userId) => {
    const response = await api.post(
      `/projects/${projectId}/members/${userId}`
    );
    return response.data;
  },

  // Remove a user from a project
  removeMember: async (projectId, userId) => {
    await api.delete(
      `/projects/${projectId}/members/${userId}`
    );
  },
};

export default projectMemberService;
