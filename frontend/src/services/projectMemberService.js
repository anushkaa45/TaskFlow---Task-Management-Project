
import api from "./api";

const projectMemberService = {
  // Get all members assigned to a project
  getProjectMembers: async (projectId) => {
    const { data } = await api.get(
      `/projects/${projectId}/members`
    );

    return data;
  },

  // Add a user to a project
  addMember: async (projectId, userId) => {
    const { data } = await api.post(
      `/projects/${projectId}/members/${userId}`
    );

    return data;
  },

  // Remove a user from a project
  removeMember: async (projectId, userId) => {
    await api.delete(
      `/projects/${projectId}/members/${userId}`
    );
  },
};

export default projectMemberService;
