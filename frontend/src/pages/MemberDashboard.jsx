import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  AlertTriangle,
  Activity,
  Target,
  RefreshCw,
  CalendarDays,
  ListTodo,
  TrendingUp,
  ArrowUpRight,
  Loader2,
} from "lucide-react";

import api from "../services/api";

// ------------------------------------------
// Formatting helpers
// ------------------------------------------

const formatNumber = (value) => (Number(value) || 0).toLocaleString("en-IN");

function formatDate(date) {
  if (!date) return "No due date";

  // Handle date-only values without timezone shifting.
  const parsedDate = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusStyle(status) {
  const styles = {
    TODO: "bg-amber-50 text-amber-700 ring-amber-100",
    IN_PROGRESS: "bg-blue-50 text-blue-700 ring-blue-100",
    COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  };

  return (
    styles[String(status || "").toUpperCase()] ||
    "bg-slate-100 text-slate-600 ring-slate-200"
  );
}

function getPriorityStyle(priority) {
  const styles = {
    HIGH: "bg-rose-50 text-rose-700",
    MEDIUM: "bg-amber-50 text-amber-700",
    LOW: "bg-slate-100 text-slate-600",
  };

  return (
    styles[String(priority || "").toUpperCase()] ||
    "bg-slate-100 text-slate-600"
  );
}

// ------------------------------------------
// Reusable components
// ------------------------------------------

function StatCard({ title, value, description, icon: Icon, tone }) {
  const tones = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    sky: "bg-sky-50 text-sky-700",
    red: "bg-rose-50 text-rose-700",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5">
      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tones[tone] || tones.blue}`}>
          <Icon size={21} strokeWidth={2} />
        </div>
        <span className="text-3xl font-extrabold tracking-tight text-slate-900">
          {formatNumber(value)}
        </span>
      </div>

      <div className="mt-5">
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
    </article>
  );
}

function ProgressBar({ percentage, label = "Task completion" }) {
  const numericValue = Number(percentage);
  const value = Number.isFinite(numericValue)
    ? Math.min(100, Math.max(0, numericValue))
    : 0;

  return (
    <div
      className="h-2.5 overflow-hidden rounded-full bg-slate-100"
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-blue-700 to-sky-400 transition-all duration-700"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function StatusBadge({ status }) {
  const label = String(status || "UNKNOWN").replaceAll("_", " ");

  return (
    <span className={`inline-flex rounded-full px-3 py-1.5 text-[11px] font-semibold ring-1 ring-inset ${getStatusStyle(status)}`}>
      {label}
    </span>
  );
}

function PriorityBadge({ priority }) {
  const label = String(priority || "NORMAL").replaceAll("_", " ");

  return (
    <span className={`inline-flex rounded-full px-3 py-1.5 text-[11px] font-semibold ${getPriorityStyle(priority)}`}>
      {label}
    </span>
  );
}

function DashboardLoader() {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white">
      <Loader2 className="animate-spin text-blue-600" size={34} />
      <p className="mt-4 text-sm font-semibold text-slate-700">
        Loading your dashboard...
      </p>
      <p className="mt-1 text-xs text-slate-400">
        Fetching your tasks and statistics.
      </p>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-10 text-center">
      <ListTodo className="mx-auto text-slate-400" size={30} />
      <p className="mt-3 text-sm text-slate-500">{message}</p>
    </div>
  );
}

function DashboardError({ message, onRetry, loading }) {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-rose-100 bg-white p-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
        <AlertTriangle size={28} />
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
// Member dashboard
// ------------------------------------------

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

  const upcomingTasks = useMemo(
    () => dashboard?.upcomingTasks || [],
    [dashboard]
  );

  if (loading && !dashboard) return <DashboardLoader />;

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

  const totalTasks = Number(dashboard.totalAssignedTasks) || 0;
  const completedTasks = Number(dashboard.completedTasks) || 0;
  const completionPercentage = Math.min(
    100,
    Math.max(0, Number(dashboard.completionPercentage) || 0)
  );

  const stats = [
    {
      title: "Assigned Tasks",
      value: dashboard.totalAssignedTasks,
      description: "Tasks assigned to you",
      icon: Target,
      tone: "blue",
    },
    {
      title: "Completed",
      value: dashboard.completedTasks,
      description: "Successfully completed",
      icon: CheckCircle2,
      tone: "green",
    },
    {
      title: "To Do",
      value: dashboard.pendingTasks,
      description: "Waiting to be started",
      icon: Clock3,
      tone: "amber",
    },
    {
      title: "In Progress",
      value: dashboard.inProgressTasks,
      description: "Currently being worked on",
      icon: Activity,
      tone: "sky",
    },
    {
      title: "Overdue",
      value: dashboard.overdueTasks,
      description: "Past their due date",
      icon: AlertTriangle,
      tone: "red",
    },
  ];

  const distribution = [
    {
      label: "To Do",
      value: Number(dashboard.pendingTasks) || 0,
      color: "bg-amber-500",
      text: "text-amber-700",
    },
    {
      label: "In Progress",
      value: Number(dashboard.inProgressTasks) || 0,
      color: "bg-blue-600",
      text: "text-blue-700",
    },
    {
      label: "Completed",
      value: completedTasks,
      color: "bg-emerald-500",
      text: "text-emerald-700",
    },
  ];

  return (
    <div className="space-y-7 pb-6">
      {/* Welcome banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#172554] via-blue-800 to-blue-600 px-6 py-7 text-white shadow-lg shadow-blue-950/10 sm:px-8">
        <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[36px] border-white/10" />
        <div className="pointer-events-none absolute -bottom-28 right-40 h-52 w-52 rounded-full bg-white/10" />

        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">
              My workspace
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Your work, at a glance.
            </h1>
            <p className="mt-2 text-sm leading-6 text-blue-100 sm:text-[15px]">
              Keep track of your assigned tasks, deadlines and personal
              progress in one place.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchDashboard}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/15 px-4 py-2.5 text-sm font-semibold text-white shadow-sm backdrop-blur transition hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </section>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchDashboard}
            className="shrink-0 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Performance overview */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Performance overview
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            A quick summary of your current workload.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      {/* Progress and status distribution */}
      <div className="grid gap-5 xl:grid-cols-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-3">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <TrendingUp size={18} />
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  Overall task completion
                </h2>
              </div>
              <p className="mt-3 text-sm text-slate-500">
                Your completed tasks compared to all assigned tasks.
              </p>
            </div>

            <span className="text-3xl font-extrabold tracking-tight text-blue-700">
              {completionPercentage.toFixed(1)}%
            </span>
          </div>

          <div className="mt-7">
            <ProgressBar percentage={completionPercentage} />
          </div>

          <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs font-medium text-slate-500">
            <span>{formatNumber(completedTasks)} completed</span>
            <span>{formatNumber(totalTasks)} assigned tasks</span>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="mb-5">
            <h2 className="text-base font-bold text-slate-900">Task status</h2>
            <p className="mt-1 text-sm text-slate-500">
              Breakdown of your assigned tasks.
            </p>
          </div>

          <div className="space-y-4">
            {distribution.map((item) => {
              const percentage =
                totalTasks > 0 ? (item.value / totalTasks) * 100 : 0;

              return (
                <div key={item.label}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <span className={`text-sm font-semibold ${item.text}`}>
                      {item.label}
                    </span>
                    <span className="text-sm font-bold text-slate-700">
                      {formatNumber(item.value)}
                      <span className="ml-1 text-xs font-medium text-slate-400">
                        ({percentage.toFixed(0)}%)
                      </span>
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-700`}
                      style={{ width: `${Math.min(100, percentage)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Upcoming deadlines */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Upcoming deadlines
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your next tasks, arranged by due date.
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
            <CalendarDays size={14} />
            {upcomingTasks.length} upcoming
          </span>
        </div>

        {upcomingTasks.length === 0 ? (
          <EmptyState message="No upcoming tasks. You're all caught up!" />
        ) : (
          <div className="divide-y divide-slate-100">
            {upcomingTasks.map((task) => (
              <article
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <CalendarDays size={19} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="break-words text-sm font-semibold text-slate-800">
                      {task.title || "Untitled task"}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {task.projectName || "No project name"}
                    </p>
                    <p className="mt-1.5 text-xs font-medium text-slate-500">
                      Due {formatDate(task.dueDate)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={task.priority} />
                  <StatusBadge status={task.status} />
                  <ArrowUpRight
                    className="hidden text-slate-300 sm:block"
                    size={16}
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="flex items-center gap-2 pb-2 text-xs text-slate-400">
        <Activity size={14} />
        Dashboard statistics are fetched from your TaskFlow backend.
      </div>
    </div>
  );
}
