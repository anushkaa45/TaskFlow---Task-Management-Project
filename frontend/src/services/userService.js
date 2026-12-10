import api from "./api";

const userService = {
  // Get currently logged-in user's profile
  getCurrentUser: async () => {
    const response = await api.get("/users/me");
    return response.data;
  },

  // Get all users (Admin)
  getAllUsers: async () => {
    const response = await api.get("/users");
    return response.data;
  },

  // Update logged-in user's profile
  updateCurrentUserProfile: async (profileData) => {
    const response = await api.put(
      "/users/me/profile",
      profileData
    );

    return response.data;
  },

  // Upload or change profile photo
  uploadProfilePhoto: async (file) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.put(
      "/users/me/photo",
      formData
    );

    return response.data;
  },

  // Remove profile photo
  removeProfilePhoto: async () => {
    const response = await api.delete("/users/me/photo");
    return response.data;
  },

  // Retrieve profile photo as a Blob
  getProfilePhoto: async (userId) => {
    const response = await api.get(
      `/users/${userId}/photo`,
      {
        responseType: "blob",
      }
    );

    return response.data;
  },
};

export default userService;