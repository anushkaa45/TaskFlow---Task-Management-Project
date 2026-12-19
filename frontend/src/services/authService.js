
import api from "./api";

const authService = {
  // Login using email and password
  login: async (credentials) => {
    const response = await api.post(
      "/auth/login",
      credentials
    );

    return response.data;
  },

  // Exchange Google OAuth authorization code for JWT
  exchangeOAuthCode: async (code) => {
    const response = await api.post(
      "/auth/oauth/exchange",
      { code }
    );

    return response.data;
  },
};

export default authService;
