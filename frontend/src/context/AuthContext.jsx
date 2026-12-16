
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import userService from "../services/userService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem("taskflow_token");

    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    setLoading(true);

    try {
      const currentUser = await userService.getCurrentUser();

      setUser(currentUser);
      return currentUser;
    } catch (error) {
      console.error("Failed to fetch current user:", error);

      setUser(null);

      // Remove token only if authentication is invalid or expired
      if (error.response?.status === 401) {
        localStorage.removeItem("taskflow_token");
      }

      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
