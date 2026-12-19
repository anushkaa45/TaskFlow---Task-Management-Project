import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";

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
          throw new Error("JWT token was not received.");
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
          throw new Error("Unable to load your user profile.");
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
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-sky-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-blue-100/60 blur-3xl" />

        <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/60 sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-100">
            <AlertCircle size={28} />
          </div>

          <h2 className="mt-6 text-2xl font-bold text-slate-900">
            Login failed
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            {error}
          </p>

          <button
            type="button"
            onClick={() => navigate("/login", { replace: true })}
            className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 focus:outline-none focus:ring-4 focus:ring-sky-100"
          >
            <ArrowLeft size={17} />
            Back to Login
          </button>

          <p className="mt-5 text-xs text-slate-400">
            You can try signing in again with Google.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-sky-100/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-blue-100/60 blur-3xl" />

      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/60 sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 ring-1 ring-sky-100">
          <ShieldCheck size={28} />
        </div>

        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">
          Task<span className="text-sky-700">Flow</span>
        </h1>

        <div className="mx-auto mt-8 flex h-12 w-12 items-center justify-center rounded-full bg-sky-50 text-sky-700">
          <LoaderCircle size={26} className="animate-spin" />
        </div>

        <h2 className="mt-5 text-lg font-bold text-slate-800">
          Connecting your account
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          We're securely verifying your Google account and preparing your workspace.
        </p>

        <div className="mt-7 flex items-center justify-center gap-2 text-xs font-medium text-slate-400">
          <RefreshCw size={13} className="animate-spin" />
          Please don't close this page
        </div>
      </div>
    </div>
  );
}
