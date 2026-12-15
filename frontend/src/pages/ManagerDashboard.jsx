
import { useCallback, useEffect, useState } from "react";
import {
  FolderKanban,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  TrendingUp,
  Users,
  RefreshCw,
  Activity,
  Target,
  CircleDashed,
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
  const value = Number.isFinite(Number(percentage))
    ? Math.min(100, Math.max(0, Number(percentage)))
    : 0;

  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
      <div
        className="h-full rounded-full bg-blue-600 transition-all duration-500"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function HealthBadge({ health }) {
  const normalizedHealth = (health || "UNKNOWN").toUpperCase();

  const styles = {
    ON_TRACK: "bg-emerald-50 text-emerald-700",
    AT_RISK: "bg-amber-50 text-amber-700",
    DELAYED: "bg-red-50 text-red-700",
    COMPLETED: "bg-blue-50 text-blue-700",
    UNKNOWN: "bg-slate-100 text-slate-600",
  };

  const label = normalizedHealth.replaceAll("_", " ");

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${
        styles[normalizedHealth] || styles.UNKNOWN
      }`}
    >
      {label}
    </span>
  );
}

// ----------------------------------
// Loading Component
// ----------------------------------

function DashboardLoader() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center">
      <RefreshCw className="animate-spin text-blue-600" size={35} />

      <p className="mt-4 font-medium text-slate-600">
        Loading manager dashboard...
      </p>

      <p className="mt-1 text-sm text-slate-400">
        Fetching your project and team statistics.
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
      <FolderKanban className="mx-auto text-slate-400" size={32} />

      <p className="mt-3 text-sm text-slate-500">
        {message}
      </p>
    </div>
  );
}

// ----------------------------------
// Main Manager Dashboard
// ----------------------------------

export default function ManagerDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/dashboard/manager");

      setDashboard(response.data);
    } catch (err) {
      console.error("Manager dashboard error:", err);

      const status = err.response?.status;

      if (status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (status === 403) {
        setError("You do not have permission to access the Manager Dashboard.");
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
          className="mt-6 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  if (!dashboard) {
    return null;
  }

  const projectStatistics = dashboard.projectStatistics || [];
  const memberPerformance = dashboard.memberPerformance || [];

  const stats = [
    {
      title: "Total Projects",
      value: dashboard.totalProjects,
      description: "Projects under your management",
      icon: FolderKanban,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Total Tasks",
      value: dashboard.totalTasks,
      description: "Tasks across your projects",
      icon: Target,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Completed Tasks",
      value: dashboard.completedTasks,
      description: "Successfully completed tasks",
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Pending Tasks",
      value: dashboard.pendingTasks,
      description: "Tasks waiting to be started",
      icon: CircleDashed,
      color: "bg-amber-50 text-amber-600",
    },
    {
      title: "In Progress",
      value: dashboard.inProgressTasks,
      description: "Tasks currently being worked on",
      icon: Activity,
      color: "bg-sky-50 text-sky-600",
    },
    {
      title: "Overdue Tasks",
      value: dashboard.overdueTasks,
      description: "Tasks past their deadlines",
      icon: AlertTriangle,
      color: "bg-red-50 text-red-600",
    },
    {
      title: "High Priority",
      value: dashboard.highPriorityTasks,
      description: "Tasks requiring extra attention",
      icon: TrendingUp,
      color: "bg-orange-50 text-orange-600",
    },
  ];

  const completionPercentage =
    dashboard.totalTasks > 0
      ? Math.round(
          (dashboard.completedTasks / dashboard.totalTasks) * 100
        )
      : 0;

  return (
    <div className="space-y-8">

      {/* ================================= */}
      {/* HEADER */}
      {/* ================================= */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-blue-600">
            WORKSPACE OVERVIEW
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Project Manager Dashboard
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor your projects, tasks and team performance.
          </p>
        </div>

        <button
          onClick={fetchDashboard}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <span>{error}</span>
          <button
            onClick={fetchDashboard}
            className="shrink-0 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* ================================= */}
      {/* STATISTICS */}
      {/* ================================= */}

      <section>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-800">
            Performance Overview
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Current statistics for your managed workspace.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      {/* ================================= */}
      {/* OVERALL PROGRESS */}
      {/* ================================= */}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Overall Task Completion
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Completion across all your managed projects.
            </p>
          </div>

          <span className="text-3xl font-bold text-blue-600">
            {completionPercentage}%
          </span>
        </div>

        <div className="mt-5">
          <ProgressBar percentage={completionPercentage} />
        </div>

        <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-slate-500">
          <span>
            {dashboard.completedTasks} completed tasks
          </span>

          <span>
            {dashboard.totalTasks} total tasks
          </span>
        </div>
      </section>

      {/* ================================= */}
      {/* PROJECT STATISTICS */}
      {/* ================================= */}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-800">
            Project Performance
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Track progress and health of individual projects.
          </p>
        </div>

        {projectStatistics.length === 0 ? (
          <EmptyState message="No project statistics available yet." />
        ) : (
          <div className="space-y-6">
            {projectStatistics.map((project) => (
              <div
                key={project.projectId}
                className="rounded-xl border border-slate-200/80 bg-white p-4 transition hover:border-blue-200 hover:shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      {project.projectName}
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Project ID: {project.projectId}
                    </p>
                  </div>

                  <HealthBadge health={project.projectHealth} />
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-600">
                    Completion Progress
                  </span>

                  <span className="text-sm font-bold text-blue-600">
                    {Number(project.completionPercentage || 0).toFixed(1)}%
                  </span>
                </div>

                <div className="mt-2">
                  <ProgressBar
                    percentage={project.completionPercentage}
                  />
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                  {[
                    {
                      label: "Total",
                      value: project.totalTasks,
                      tile: "bg-slate-50 border-slate-200",
                      number: "text-slate-800",
                    },
                    {
                      label: "Completed",
                      value: project.completedTasks,
                      tile: "bg-emerald-50/80 border-emerald-100",
                      number: "text-emerald-700",
                    },
                    {
                      label: "To Do",
                      value: project.pendingTasks,
                      tile: "bg-amber-50/80 border-amber-100",
                      number: "text-amber-700",
                    },
                    {
                      label: "In Progress",
                      value: project.inProgressTasks,
                      tile: "bg-blue-50/80 border-blue-100",
                      number: "text-blue-700",
                    },
                    {
                      label: "Overdue",
                      value: project.overdueTasks,
                      tile: "bg-red-50/80 border-red-100",
                      number: "text-red-700",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`rounded-xl border px-3 py-3 ${item.tile}`}
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {item.label}
                      </p>
                      <p className={`mt-1 text-xl font-bold ${item.number}`}>
                        {item.value ?? 0}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ================================= */}
      {/* TEAM PERFORMANCE */}
      {/* ================================= */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Users size={22} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Team Performance
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Monitor task completion across your team.
              </p>
            </div>
          </div>
        </div>

        {memberPerformance.length === 0 ? (
          <div className="px-6 pb-6">
            <EmptyState message="No team performance information available yet." />
          </div>
        ) : (
          <>
          {/* Compact cards for mobile screens */}
          <div className="space-y-3 px-4 pb-5 md:hidden">
            {memberPerformance.map((member) => (
              <div
                key={member.userId}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 font-bold text-blue-700">
                      {(member.userName || "U").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {member.userName}
                      </p>
                      <p className="text-xs text-slate-400">ID: {member.userId}</p>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-blue-700">
                    {Number(member.completionPercentage || 0).toFixed(1)}%
                  </span>
                </div>

                <div className="mt-3">
                  <ProgressBar percentage={member.completionPercentage} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    ["Assigned", member.assignedTasks, "text-slate-700", "bg-slate-50"],
                    ["Completed", member.completedTasks, "text-emerald-700", "bg-emerald-50"],
                    ["In Progress", member.inProgressTasks, "text-blue-700", "bg-blue-50"],
                    ["To Do", member.pendingTasks, "text-amber-700", "bg-amber-50"],
                    ["Overdue", member.overdueTasks, "text-red-700", "bg-red-50"],
                  ].map(([label, value, color, background]) => (
                    <div key={label} className={`rounded-lg px-3 py-2 ${background}`}>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        {label}
                      </p>
                      <p className={`mt-1 text-base font-bold ${color}`}>
                        {value ?? 0}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Full table for tablet and desktop */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">
                    Team Member
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Assigned
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Completed
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    In Progress
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Pending
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Overdue
                  </th>

                  <th className="px-6 py-4 font-semibold">
                    Completion
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {memberPerformance.map((member) => (
                  <tr
                    key={member.userId}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 font-bold text-blue-700">
                          {(member.userName || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-800">
                            {member.userName}
                          </p>

                          <p className="text-xs text-slate-400">
                            ID: {member.userId}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-5 font-semibold text-slate-700">
                      {member.assignedTasks}
                    </td>

                    <td className="px-6 py-5 font-semibold text-emerald-600">
                      {member.completedTasks}
                    </td>

                    <td className="px-6 py-5 text-slate-600">
                      {member.inProgressTasks}
                    </td>

                    <td className="px-6 py-5 text-slate-600">
                      {member.pendingTasks}
                    </td>

                    <td className="px-6 py-5 font-semibold text-red-600">
                      {member.overdueTasks}
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex min-w-[120px] items-center gap-3">
                        <div className="flex-1">
                          <ProgressBar
                            percentage={member.completionPercentage}
                          />
                        </div>

                        <span className="text-xs font-bold text-slate-700">
                          {Number(
                            member.completionPercentage || 0
                          ).toFixed(1)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      {/* ================================= */}
      {/* FOOTER */}
      {/* ================================= */}

      <div className="flex items-center gap-2 pb-4 text-xs text-slate-400">
        <Activity size={15} />
        Dashboard statistics are fetched from your TaskFlow backend.
      </div>

    </div>
  );
}
