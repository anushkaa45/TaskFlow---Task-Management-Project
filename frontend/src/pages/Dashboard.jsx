
import { useCallback, useEffect, useState } from "react";
import {
  FolderKanban,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  Activity,
  Target,
  RefreshCw,
  CalendarDays,
  ListTodo,
  TrendingUp,
} from "lucide-react";

import api from "../services/api";

// ----------------------------------
// Reusable Components
// ----------------------------------

function StatCard({ title, value, description, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={22} />
        </div>

        <span className="text-3xl font-bold text-slate-800">
          {value ?? 0}
        </span>
      </div>

      <p className="mt-5 text-sm font-semibold text-slate-700">
        {title}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {description}
      </p>
    </div>
  );
}

function ProgressBar({ percentage }) {
  const value = Math.min(
    100,
    Math.max(0, Number(percentage) || 0)
  );

  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
      <div
        className="h-full rounded-full bg-blue-600 transition-all duration-500"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    TODO: "bg-amber-50 text-amber-700",
    IN_PROGRESS: "bg-blue-50 text-blue-700",
    COMPLETED: "bg-emerald-50 text-emerald-700",
  };

  const label = (status || "UNKNOWN")
    .replaceAll("_", " ");

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {label}
    </span>
  );
}

function formatDate(date) {
  if (!date) return "No due date";

  const parsedDate = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Invalid date";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ----------------------------------
// Loading Component
// ----------------------------------

function DashboardLoader() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center">
      <RefreshCw
        className="animate-spin text-blue-600"
        size={35}
      />

      <p className="mt-4 font-medium text-slate-600">
        Loading your dashboard...
      </p>

      <p className="mt-1 text-sm text-slate-400">
        Fetching your tasks and statistics.
      </p>
    </div>
  );
}

// ----------------------------------
// Empty State
// ----------------------------------

function EmptyState({ message }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center">
      <ListTodo
        className="mx-auto text-slate-400"
        size={32}
      />

      <p className="mt-3 text-sm text-slate-500">
        {message}
      </p>
    </div>
  );
}

// ----------------------------------
// Main Member Dashboard
// ----------------------------------

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/dashboard/member");
      setDashboard(response.data);
    } catch (err) {
      console.error("Member dashboard error:", err);

      const status = err.response?.status;

      if (status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (status === 403) {
        setError("You do not have permission to access the Member Dashboard.");
      } else if (err.response) {
        setError(
          err.response.data?.message ||
          "Unable to load dashboard information."
        );
      } else {
        setError(
          "Unable to connect to the server. Please check your backend connection."
        );
      }

      setDashboard(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading && !dashboard) {
    return <DashboardLoader />;
  }

  if (error && !dashboard) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-red-100 bg-white p-8 text-center">
        <AlertTriangle className="text-red-500" size={40} />

        <h2 className="mt-4 text-lg font-bold text-slate-800">
          Dashboard Could Not Load
        </h2>

        <p className="mt-2 max-w-md text-sm text-slate-500">
          {error}
        </p>

        <button
          onClick={fetchDashboard}
          className="mt-6 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  if (!dashboard) return null;

  const stats = [
    {
      title: "Total Assigned Tasks",
      value: dashboard.totalAssignedTasks,
      description: "Tasks assigned to you",
      icon: Target,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Completed Tasks",
      value: dashboard.completedTasks,
      description: "Successfully completed",
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Pending Tasks",
      value: dashboard.pendingTasks,
      description: "Waiting to be started",
      icon: Clock3,
      color: "bg-amber-50 text-amber-600",
    },
    {
      title: "In Progress",
      value: dashboard.inProgressTasks,
      description: "Currently being worked on",
      icon: Activity,
      color: "bg-sky-50 text-sky-600",
    },
    {
      title: "Overdue Tasks",
      value: dashboard.overdueTasks,
      description: "Past their due date",
      icon: AlertTriangle,
      color: "bg-red-50 text-red-600",
    },
  ];

  const upcomingTasks = dashboard.upcomingTasks || [];

  const completionPercentage = Math.min(
    100,
    Math.max(0, Number(dashboard.completionPercentage) || 0)
  );

  return (
    <div className="space-y-8">

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-blue-600">
            MY WORKSPACE
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Member Dashboard
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Track your assigned tasks and personal progress.
          </p>
        </div>

        <button
          onClick={fetchDashboard}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {error}
        </div>
      )}

      {/* PERFORMANCE OVERVIEW */}

      <section>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-800">
            Performance Overview
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Your current task statistics.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      {/* OVERALL COMPLETION */}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Overall Task Completion
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Your completed tasks compared to all assigned tasks.
            </p>
          </div>

          <span className="text-3xl font-bold text-blue-600">
            {completionPercentage.toFixed(1)}%
          </span>
        </div>

        <div className="mt-5">
          <ProgressBar percentage={completionPercentage} />
        </div>

        <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-slate-500">
          <span>
            {dashboard.completedTasks} completed
          </span>

          <span>
            {dashboard.totalAssignedTasks} assigned tasks
          </span>
        </div>
      </section>

      {/* UPCOMING DEADLINES */}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-800">
            Upcoming Deadlines
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Your next tasks, arranged by due date.
          </p>
        </div>

        {upcomingTasks.length === 0 ? (
          <EmptyState message="No upcoming tasks. You're all caught up!" />
        ) : (
          <div className="space-y-4">
            {upcomingTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 p-4 transition hover:border-blue-200 hover:bg-slate-50/50"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                    <CalendarDays size={20} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-800">
                      {task.title}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {task.projectName || "No project name"}
                    </p>

                    <p className="mt-2 text-xs text-slate-500">
                      Due: {formatDate(task.dueDate)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    task.priority === "HIGH"
                      ? "bg-red-50 text-red-700"
                      : task.priority === "MEDIUM"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-slate-100 text-slate-600"
                  }`}>
                    {task.priority || "NORMAL"}
                  </span>

                  <StatusBadge status={task.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* TASK STATUS DISTRIBUTION */}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-800">
            Task Status Distribution
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Breakdown of your assigned tasks.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              label: "To Do",
              value: dashboard.pendingTasks,
              color: "bg-amber-500",
              text: "text-amber-700",
              background: "bg-amber-50",
            },
            {
              label: "In Progress",
              value: dashboard.inProgressTasks,
              color: "bg-blue-500",
              text: "text-blue-700",
              background: "bg-blue-50",
            },
            {
              label: "Completed",
              value: dashboard.completedTasks,
              color: "bg-emerald-500",
              text: "text-emerald-700",
              background: "bg-emerald-50",
            },
          ].map((item) => {
            const total = Number(dashboard.totalAssignedTasks) || 0;
            const percentage = total > 0
              ? (Number(item.value) / total) * 100
              : 0;

            return (
              <div
                key={item.label}
                className={`rounded-xl border border-slate-100 p-4 ${item.background}`}
              >
                <p className={`text-sm font-semibold ${item.text}`}>
                  {item.label}
                </p>

                <p className="mt-2 text-2xl font-bold text-slate-800">
                  {item.value ?? 0}
                </p>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  {percentage.toFixed(1)}% of assigned tasks
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* FOOTER */}

      <div className="flex items-center gap-2 pb-4 text-xs text-slate-400">
        <TrendingUp size={15} />
        Dashboard statistics are fetched from your TaskFlow backend.
      </div>
    </div>
  );
}
