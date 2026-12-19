
import api from "./api";

const userService = {
  // Register a new user
  register: async (userData) => {
    const { data } = await api.post(
      "/users/register",
      userData
    );

    return data;
  },

  // Get currently logged-in user's profile
  getCurrentUser: async () => {
    const { data } = await api.get("/users/me");

    return data;
  },

  // Get all users (Admin)
  getAllUsers: async () => {
    const { data } = await api.get("/users");

    return data;
  },

  // Update current user's profile
  updateCurrentUserProfile: async (profileData) => {
    const { data } = await api.put(
      "/users/me/profile",
      profileData
    );

    return data;
  },

  // Upload or change profile photo
  uploadProfilePhoto: async (file) => {
    const formData = new FormData();

    formData.append("file", file);

    const { data } = await api.put(
      "/users/me/photo",
      formData
    );

    return data;
  },

  // Remove profile photo
  removeProfilePhoto: async () => {
    const { data } = await api.delete(
      "/users/me/photo"
    );

    return data;
  },

  // Retrieve profile photo as Blob
  getProfilePhoto: async (userId) => {
    const { data } = await api.get(
      `/users/${userId}/photo`,
      {
        responseType: "blob",
      }
    );

    return data;
  },
};

export default userService;
