import { useCallback, useEffect, useMemo, useState } from "react";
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
  Loader2,
  ArrowUpRight,
} from "lucide-react";

import api from "../services/api";

// ------------------------------------------
// Helpers
// ------------------------------------------

const formatNumber = (value) =>
  (Number(value) || 0).toLocaleString("en-IN");

const formatPercentage = (value) => {
  const number = Number(value);
  return Number.isFinite(number)
    ? `${Math.min(100, Math.max(0, number)).toFixed(1)}%`
    : "0.0%";
};

const getHealthStyle = (health) => {
  const styles = {
    ON_TRACK: "bg-emerald-50 text-emerald-700",
    AT_RISK: "bg-amber-50 text-amber-700",
    DELAYED: "bg-rose-50 text-rose-700",
    COMPLETED: "bg-blue-50 text-blue-700",
  };

  return styles[String(health || "").toUpperCase()] ||
    "bg-slate-100 text-slate-600";
};

const getHealthLabel = (health) =>
  String(health || "UNKNOWN").replaceAll("_", " ").toUpperCase();

// ------------------------------------------
// Reusable components
// ------------------------------------------

function StatCard({ title, value, description, icon: Icon, color }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5">
      <div className="flex items-start justify-between">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
          <Icon size={21} />
        </div>
        <ArrowUpRight size={17} className="text-slate-300" />
      </div>

      <p className="mt-5 text-sm font-semibold text-slate-500">{title}</p>
      <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
        {formatNumber(value)}
      </p>
      <p className="mt-2 text-xs text-slate-400">{description}</p>
    </article>
  );
}

function ProgressBar({ percentage, color = "bg-blue-600" }) {
  const value = Number(percentage);
  const safeValue = Number.isFinite(value)
    ? Math.min(100, Math.max(0, value))
    : 0;

  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-slate-100"
      role="progressbar"
      aria-valuenow={safeValue}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}

function HealthBadge({ health }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${getHealthStyle(health)}`}
    >
      {getHealthLabel(health)}
    </span>
  );
}

function EmptyState({ message }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center">
      <FolderKanban size={32} className="mx-auto text-slate-300" />
      <p className="mt-3 text-sm text-slate-500">{message}</p>
    </div>
  );
}

function DashboardLoader() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center">
      <Loader2 size={34} className="animate-spin text-blue-600" />
      <p className="mt-4 font-semibold text-slate-700">
        Loading manager dashboard...
      </p>
      <p className="mt-1 text-sm text-slate-400">
        Fetching your project and team statistics.
      </p>
    </div>
  );
}

function DashboardError({ message, onRetry, loading }) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-rose-100 bg-white p-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
        <AlertTriangle size={27} />
      </div>
      <h2 className="mt-4 text-lg font-bold text-slate-900">
        Dashboard could not load
      </h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        disabled={loading}
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        Try again
      </button>
    </div>
  );
}

// ------------------------------------------
// Main Manager Dashboard
// ------------------------------------------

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
        setError(
          "You do not have permission to access the Manager Dashboard."
        );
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

  const projectStatistics = useMemo(
    () => dashboard?.projectStatistics || [],
    [dashboard]
  );

  const memberPerformance = useMemo(
    () => dashboard?.memberPerformance || [],
    [dashboard]
  );

  if (loading && !dashboard) {
    return <DashboardLoader />;
  }

  if (error && !dashboard) {
    return (
      <DashboardError
        message={error}
        onRetry={fetchDashboard}
        loading={loading}
      />
    );
  }

  if (!dashboard) return null;

  const totalTasks = Number(dashboard.totalTasks) || 0;
  const completedTasks = Number(dashboard.completedTasks) || 0;
  const completionPercentage =
    totalTasks > 0
      ? Math.min(100, (completedTasks / totalTasks) * 100)
      : 0;

  const stats = [
    {
      title: "Total Projects",
      value: dashboard.totalProjects,
      description: "Projects under your management",
      icon: FolderKanban,
      color: "bg-blue-50 text-blue-700",
    },
    {
      title: "Total Tasks",
      value: dashboard.totalTasks,
      description: "Tasks across your projects",
      icon: Target,
      color: "bg-indigo-50 text-indigo-700",
    },
    {
      title: "Completed Tasks",
      value: dashboard.completedTasks,
      description: "Successfully completed tasks",
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "Pending Tasks",
      value: dashboard.pendingTasks,
      description: "Tasks waiting to be started",
      icon: CircleDashed,
      color: "bg-amber-50 text-amber-700",
    },
    {
      title: "In Progress",
      value: dashboard.inProgressTasks,
      description: "Tasks currently being worked on",
      icon: Activity,
      color: "bg-sky-50 text-sky-700",
    },
    {
      title: "Overdue Tasks",
      value: dashboard.overdueTasks,
      description: "Tasks past their deadlines",
      icon: AlertTriangle,
      color: "bg-rose-50 text-rose-700",
    },
    {
      title: "High Priority",
      value: dashboard.highPriorityTasks,
      description: "Tasks requiring extra attention",
      icon: TrendingUp,
      color: "bg-orange-50 text-orange-700",
    },
  ];

  const teamSummary = [
    {
      label: "Assigned",
      key: "assignedTasks",
      color: "text-slate-700",
      background: "bg-slate-50",
    },
    {
      label: "Completed",
      key: "completedTasks",
      color: "text-emerald-700",
      background: "bg-emerald-50",
    },
    {
      label: "In Progress",
      key: "inProgressTasks",
      color: "text-blue-700",
      background: "bg-blue-50",
    },
    {
      label: "Pending",
      key: "pendingTasks",
      color: "text-amber-700",
      background: "bg-amber-50",
    },
    {
      label: "Overdue",
      key: "overdueTasks",
      color: "text-rose-700",
      background: "bg-rose-50",
    },
  ];

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-blue-600" />
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
              Workspace overview
            </p>
          </div>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">
            Project Manager Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor your projects, tasks and team performance.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchDashboard}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh dashboard
        </button>
      </section>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchDashboard}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Performance Overview
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Current statistics for your managed workspace.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      {/* Overall completion */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp size={19} className="text-blue-700" />
              <h2 className="text-lg font-bold text-slate-900">
                Overall Task Completion
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Completion across all your managed projects.
            </p>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
              Completion rate
            </p>
            <p className="mt-0.5 text-2xl font-extrabold text-slate-900">
              {formatPercentage(completionPercentage)}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <ProgressBar percentage={completionPercentage} />
        </div>

        <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
          <span>{formatNumber(completedTasks)} completed tasks</span>
          <span>{formatNumber(totalTasks)} total tasks</span>
        </div>
      </section>

      {/* Project performance */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div className="mb-5">
          <div className="flex items-center gap-2">
            <FolderKanban size={19} className="text-blue-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Project Performance
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Track progress and health of individual projects.
          </p>
        </div>

        {projectStatistics.length === 0 ? (
          <EmptyState message="No project statistics available yet." />
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {projectStatistics.map((project) => (
              <article
                key={project.projectId}
                className="rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:shadow-sm md:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-bold text-slate-800">
                      {project.projectName || "Untitled project"}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Project ID: {project.projectId}
                    </p>
                  </div>
                  <HealthBadge health={project.projectHealth} />
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-slate-600">
                    Completion progress
                  </span>
                  <span className="text-sm font-bold text-blue-700">
                    {formatPercentage(project.completionPercentage)}
                  </span>
                </div>

                <div className="mt-2">
                  <ProgressBar percentage={project.completionPercentage} />
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {[
                    ["Total", project.totalTasks, "bg-slate-50", "text-slate-800"],
                    ["Completed", project.completedTasks, "bg-emerald-50", "text-emerald-700"],
                    ["To Do", project.pendingTasks, "bg-amber-50", "text-amber-700"],
                    ["In Progress", project.inProgressTasks, "bg-blue-50", "text-blue-700"],
                    ["Overdue", project.overdueTasks, "bg-rose-50", "text-rose-700"],
                  ].map(([label, value, background, color]) => (
                    <div
                      key={label}
                      className={`rounded-lg px-3 py-3 ${background}`}
                    >
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        {label}
                      </p>
                      <p className={`mt-1 text-xl font-extrabold ${color}`}>
                        {formatNumber(value)}
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Team performance */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Users size={21} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Team Performance
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Monitor task completion across your team.
              </p>
            </div>
          </div>
        </div>

        {memberPerformance.length === 0 ? (
          <div className="px-5 pb-6 md:px-6">
            <EmptyState message="No team performance information available yet." />
          </div>
        ) : (
          <>
            {/* Mobile and tablet cards */}
            <div className="grid gap-3 px-4 pb-5 md:grid-cols-2 xl:hidden">
              {memberPerformance.map((member) => (
                <article
                  key={member.userId}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 font-bold text-blue-700">
                        {(member.userName || "U").charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-800">
                          {member.userName || "Unknown member"}
                        </p>
                        <p className="text-xs text-slate-400">
                          ID: {member.userId}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-blue-700">
                      {formatPercentage(member.completionPercentage)}
                    </span>
                  </div>

                  <div className="mt-3">
                    <ProgressBar percentage={member.completionPercentage} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {teamSummary.map((item) => (
                      <div
                        key={item.key}
                        className={`rounded-lg px-3 py-2 ${item.background}`}
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          {item.label}
                        </p>
                        <p className={`mt-1 text-base font-bold ${item.color}`}>
                          {formatNumber(member[item.key])}
                        </p>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Team Member</th>
                    <th className="px-6 py-4 font-semibold">Assigned</th>
                    <th className="px-6 py-4 font-semibold">Completed</th>
                    <th className="px-6 py-4 font-semibold">In Progress</th>
                    <th className="px-6 py-4 font-semibold">Pending</th>
                    <th className="px-6 py-4 font-semibold">Overdue</th>
                    <th className="px-6 py-4 font-semibold">Completion</th>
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
                            {(member.userName || "U").charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">
                              {member.userName || "Unknown member"}
                            </p>
                            <p className="text-xs text-slate-400">
                              ID: {member.userId}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-5 font-semibold text-slate-700">
                        {formatNumber(member.assignedTasks)}
                      </td>
                      <td className="px-6 py-5 font-semibold text-emerald-700">
                        {formatNumber(member.completedTasks)}
                      </td>
                      <td className="px-6 py-5 text-slate-600">
                        {formatNumber(member.inProgressTasks)}
                      </td>
                      <td className="px-6 py-5 text-slate-600">
                        {formatNumber(member.pendingTasks)}
                      </td>
                      <td className="px-6 py-5 font-semibold text-rose-700">
                        {formatNumber(member.overdueTasks)}
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex min-w-[140px] items-center gap-3">
                          <div className="flex-1">
                            <ProgressBar percentage={member.completionPercentage} />
                          </div>
                          <span className="text-xs font-bold text-slate-700">
                            {formatPercentage(member.completionPercentage)}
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

      {/* Footer */}
      <div className="flex items-center gap-2 pb-4 text-xs text-slate-400">
        <Clock3 size={14} />
        Dashboard statistics are fetched from your TaskFlow backend.
        <span className="ml-auto hidden items-center gap-1 sm:inline-flex">
          <Activity size={13} />
          Live data on refresh
        </span>
      </div>
    </div>
  );
}
