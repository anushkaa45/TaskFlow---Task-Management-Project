
import React from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import App from "./App";
import Login from "./pages/Login";
import OAuthCallback from "./pages/OAuthCallback";

import { AuthProvider } from "./context/AuthContext";

import "./index.css";

function Unauthorized() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="rounded-2xl bg-white p-8 text-center shadow-lg">
        <h1 className="text-3xl font-bold text-red-600">
          403 - Access Denied
        </h1>

        <p className="mt-3 text-slate-600">
          You are not authorized to access this page.
        </p>

        <a
          href="/"
          className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
        >
          Go to Dashboard
        </a>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<App />} />

          <Route path="/login" element={<Login />} />

          <Route
            path="/auth/callback"
            element={<OAuthCallback />}
          />

          <Route
            path="/unauthorized"
            element={<Unauthorized />}
          />

          <Route
            path="*"
            element={<div className="p-10 text-center">404 - Page Not Found</div>}
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
