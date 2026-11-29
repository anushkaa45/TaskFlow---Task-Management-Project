
import api from "./api";

const userService = {
  getCurrentUser: async () => {
    const response = await api.get("/users/me");
    return response.data;
  },
};

export default userService;
