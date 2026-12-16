import { useCallback, useEffect, useState } from "react";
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
} from "lucide-react";

import api from "../services/api";

function StatCard({ title, value, description, icon: Icon, tone }) {
  const tones = {
    blue: "bg-blue-50 text-blue-600 ring-blue-100",
    green: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    amber: "bg-amber-50 text-amber-600 ring-amber-100",
    sky: "bg-sky-50 text-sky-600 ring-sky-100",
    red: "bg-rose-50 text-rose-600 ring-rose-100",
  };

  return (
    <article className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_12px_28px_rgba(37,99,235,0.08)]">
      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}>
          <Icon size={21} strokeWidth={2} />
        </div>
        <span className="text-3xl font-bold tracking-tight text-slate-800">
          {value ?? 0}
        </span>
      </div>
      <div className="mt-5">
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
    </article>
  );
}

function ProgressBar({ percentage }) {
  const value = Math.min(100, Math.max(0, Number(percentage) || 0));

  return (
    <div
      className="h-3 overflow-hidden rounded-full bg-slate-100"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Overall task completion"
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400 transition-all duration-700"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    TODO: "bg-amber-50 text-amber-700 ring-amber-100",
    IN_PROGRESS: "bg-blue-50 text-blue-700 ring-blue-100",
    COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  };

  const label = (status || "UNKNOWN").replaceAll("_", " ");

  return (
    <span className={`inline-flex rounded-full px-3 py-1.5 text-[11px] font-semibold ring-1 ring-inset ${styles[status] || "bg-slate-100 text-slate-600 ring-slate-200"}`}>
      {label}
    </span>
  );
}

function formatDate(date) {
  if (!date) return "No due date";
  const parsedDate = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) return "Invalid date";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function DashboardLoader() {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white">
      <RefreshCw className="animate-spin text-blue-600" size={32} />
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
    <div className="flex items-center gap-4 rounded-xl border border-dashed border-blue-100 bg-sky-50/50 px-5 py-5">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-blue-500 ring-1 ring-blue-100">
        <CalendarDays size={21} />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-700">You're all caught up</p>
        <p className="mt-1 text-xs leading-5 text-slate-500">{message}</p>
      </div>
    </div>
  );
}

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

  if (loading && !dashboard) return <DashboardLoader />;

  if (error && !dashboard) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-rose-100 bg-white p-8 text-center">
        <AlertTriangle className="text-rose-500" size={38} />
        <h2 className="mt-4 text-lg font-bold text-slate-800">
          Dashboard Could Not Load
        </h2>
        <p className="mt-2 max-w-md text-sm text-slate-500">{error}</p>
        <button
          onClick={fetchDashboard}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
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

  const upcomingTasks = dashboard.upcomingTasks || [];
  const completionPercentage = Math.min(
    100,
    Math.max(0, Number(dashboard.completionPercentage) || 0)
  );
  const totalTasks = Number(dashboard.totalAssignedTasks) || 0;

  const distribution = [
    {
      label: "To Do",
      value: Number(dashboard.pendingTasks) || 0,
      color: "bg-amber-500",
      text: "text-amber-700",
      background: "bg-amber-50",
    },
    {
      label: "In Progress",
      value: Number(dashboard.inProgressTasks) || 0,
      color: "bg-blue-500",
      text: "text-blue-700",
      background: "bg-blue-50",
    },
    {
      label: "Completed",
      value: Number(dashboard.completedTasks) || 0,
      color: "bg-emerald-500",
      text: "text-emerald-700",
      background: "bg-emerald-50",
    },
  ];

  return (
    <div className="space-y-6 pb-6">
      {/* Welcome header */}
      <section className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-sky-50 via-blue-50 to-cyan-50 px-6 py-6 text-slate-800 shadow-[0_6px_20px_rgba(59,130,246,0.06)] sm:px-8 sm:py-6">
        <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[36px] border-blue-200/40" />
        <div className="pointer-events-none absolute -bottom-28 right-40 h-52 w-52 rounded-full bg-blue-200/40" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
              My workspace
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Your work, at a glance.
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-[15px]">
              Keep track of your assigned tasks, deadlines and personal
              progress in one place.
            </p>
          </div>

          <button
            onClick={fetchDashboard}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white/80 px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-sm transition hover:border-blue-300 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {error}
        </div>
      )}

      {/* Performance overview */}
      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Performance overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              A quick summary of your current workload.
            </p>
          </div>
          <span className="hidden text-xs font-medium text-slate-400 sm:block">
            Live task statistics
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      {/* Progress and status distribution */}
      <div className="grid grid-cols-1 gap-5">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.04)] ">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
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
            <span className="text-3xl font-bold tracking-tight text-blue-600">
              {completionPercentage.toFixed(1)}%
            </span>
          </div>

          <div className="mt-7">
            <ProgressBar percentage={completionPercentage} />
          </div>
          <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs font-medium text-slate-500">
            <span>{dashboard.completedTasks ?? 0} completed</span>
            <span>{totalTasks} assigned tasks</span>
          </div>
        </section>

        <section className="w-full rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.045)] sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Task status
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Breakdown of your assigned tasks.
              </p>
            </div>
            <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-500 ring-1 ring-slate-200">
              {totalTasks} total
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {distribution.map((item) => {
              const percentage =
                totalTasks > 0 ? (item.value / totalTasks) * 100 : 0;

              return (
                <div key={item.label} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                      <span className={`text-sm font-semibold ${item.text}`}>
                        {item.label}
                      </span>
                    </span>
                    <span className="text-sm font-bold text-slate-700">
                      {item.value}
                      <span className="ml-1 text-xs font-medium text-slate-400">
                        ({percentage.toFixed(0)}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-white ring-1 ring-inset ring-slate-200/70">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-700`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Upcoming deadlines */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] sm:p-6">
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
          <div className="grid gap-3">
            {upcomingTasks.map((task) => (
              <article
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-white px-4 py-4 shadow-[0_2px_8px_rgba(15,23,42,0.035)] transition hover:border-blue-200 hover:bg-blue-50/20 hover:shadow-[0_6px_16px_rgba(37,99,235,0.06)]"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                    <CalendarDays size={19} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-900">
                      {task.title}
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
                  <span
                    className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                      task.priority === "HIGH"
                        ? "bg-rose-50 text-rose-700"
                        : task.priority === "MEDIUM"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {task.priority || "NORMAL"}
                  </span>
                  <StatusBadge status={task.status} />
                  <ArrowUpRight className="hidden text-slate-300 sm:block" size={16} />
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
