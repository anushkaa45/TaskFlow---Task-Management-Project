
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import authService from "../services/authService";
import { useAuth } from "../context/AuthContext";

export default function OAuthCallback() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  const exchangeStarted = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (exchangeStarted.current) return;

    exchangeStarted.current = true;

    const exchangeCode = async () => {
      const params = new URLSearchParams(
        window.location.hash.substring(1)
      );

      const code = params.get("code");

      if (!code) {
        setError("Google login code was not found.");
        return;
      }

      try {
        const data = await authService.exchangeOAuthCode(code);

        if (!data.token) {
          throw new Error(
            "JWT token was not received."
          );
        }

        // Store JWT
        localStorage.setItem("taskflow_token", data.token);

        // Remove OAuth code from URL
        window.history.replaceState(
          null,
          "",
          window.location.pathname
        );

        // Fetch authenticated user
        const user = await refreshUser();

        if (!user) {
          throw new Error(
            "Unable to load your user profile."
          );
        }

        // Redirect to role-based dashboard
        navigate("/dashboard", { replace: true });

      } catch (err) {
        console.error("Google OAuth error:", err);

        setError(
          err.response?.data?.message ||
            err.message ||
            "Google authentication failed."
        );
      }
    };

    exchangeCode();
  }, [navigate, refreshUser]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-red-600">
            Login Failed
          </h2>

          <p className="mt-2 text-slate-600">
            {error}
          </p>

          <button
            onClick={() => navigate("/login")}
            className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-gray-600">
        Authenticating your Google account...
      </p>
    </div>
  );
}
