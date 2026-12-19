
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import userService from "../services/userService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch the currently authenticated user's profile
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

      // Clear token only when authentication is invalid
      if (error.response?.status === 401) {
        localStorage.removeItem("taskflow_token");
      }

      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Verify the existing session when the application starts
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Keep context value stable between unnecessary renders
  const contextValue = useMemo(
    () => ({
      user,
      setUser,
      loading,
      refreshUser,
    }),
    [user, loading, refreshUser]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom authentication hook
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider."
    );
  }

  return context;
}
