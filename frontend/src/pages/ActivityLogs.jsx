import { useEffect, useState } from "react";
import {
  FolderPlus,
  FolderX,
  UserPlus,
  UserMinus,
  CheckCircle2,
  ClipboardCheck,
  Pencil,
  RefreshCw,
  Trash2,
  MessageSquare,
  Activity,
  CalendarClock,
  ListChecks,
  AlertCircle,
} from "lucide-react";
import api from "../services/api";

const actionStyles = {
  PROJECT_CREATED: {
    label: "Project Created",
    color: "bg-blue-50 text-blue-700 ring-blue-100",
    icon: FolderPlus,
    iconColor: "text-blue-600",
    iconBg: "bg-blue-50",
  },
  PROJECT_DELETED: {
    label: "Project Deleted",
    color: "bg-rose-50 text-rose-700 ring-rose-100",
    icon: FolderX,
    iconColor: "text-rose-600",
    iconBg: "bg-rose-50",
  },
  PROJECT_MEMBER_ADDED: {
    label: "Member Added",
    color: "bg-sky-50 text-sky-700 ring-sky-100",
    icon: UserPlus,
    iconColor: "text-sky-600",
    iconBg: "bg-sky-50",
  },
  PROJECT_MEMBER_REMOVED: {
    label: "Member Removed",
    color: "bg-amber-50 text-amber-700 ring-amber-100",
    icon: UserMinus,
    iconColor: "text-amber-600",
    iconBg: "bg-amber-50",
  },
  TASK_CREATED: {
    label: "Task Created",
    color: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    icon: CheckCircle2,
    iconColor: "text-emerald-600",
    iconBg: "bg-emerald-50",
  },
  TASK_ASSIGNED: {
    label: "Task Assigned",
    color: "bg-blue-50 text-blue-700 ring-blue-100",
    icon: ClipboardCheck,
    iconColor: "text-blue-600",
    iconBg: "bg-blue-50",
  },
  TASK_UPDATED: {
    label: "Task Updated",
    color: "bg-sky-50 text-sky-700 ring-sky-100",
    icon: Pencil,
    iconColor: "text-sky-600",
    iconBg: "bg-sky-50",
  },
  TASK_STATUS_CHANGED: {
    label: "Status Changed",
    color: "bg-blue-50 text-blue-700 ring-blue-100",
    icon: RefreshCw,
    iconColor: "text-blue-600",
    iconBg: "bg-blue-50",
  },
  TASK_DELETED: {
    label: "Task Deleted",
    color: "bg-rose-50 text-rose-700 ring-rose-100",
    icon: Trash2,
    iconColor: "text-rose-600",
    iconBg: "bg-rose-50",
  },
  TASK_COMMENT_ADDED: {
    label: "Comment Added",
    color: "bg-sky-50 text-sky-700 ring-sky-100",
    icon: MessageSquare,
    iconColor: "text-sky-600",
    iconBg: "bg-sky-50",
  },
  TASK_COMMENT_DELETED: {
    label: "Comment Deleted",
    color: "bg-rose-50 text-rose-700 ring-rose-100",
    icon: MessageSquare,
    iconColor: "text-rose-600",
    iconBg: "bg-rose-50",
  },
  TASK_COMMENT_UPDATED: {
    label: "Comment Updated",
    color: "bg-teal-50 text-teal-700 ring-teal-100",
    icon: MessageSquare,
    iconColor: "text-teal-600",
    iconBg: "bg-teal-50",
  },
};

function getMonthKey(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Unknown month";
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

function getWeekLabel(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  const week = Math.ceil(date.getDate() / 7);
  return `Week ${week}`;
}

function groupActivities(activities) {
  const months = new Map();

  activities.forEach((activity) => {
    const monthKey = getMonthKey(activity.createdAt);
    if (!months.has(monthKey)) months.set(monthKey, new Map());

    const weeks = months.get(monthKey);
    const weekKey = getWeekLabel(activity.createdAt);
    if (!weeks.has(weekKey)) weeks.set(weekKey, []);
    weeks.get(weekKey).push(activity);
  });

  return Array.from(months.entries()).map(([month, weeks]) => ({
    month,
    weeks: Array.from(weeks.entries()).map(([week, items]) => ({
      week,
      items,
    })),
  }));
}

function ActivityLogs() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchActivities();
  }, []);

  const fetchActivities = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/activity-logs");
      setActivities(response.data || []);
    } catch (err) {
      console.error("Activity logs error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load activity logs. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const groupedActivities = groupActivities(activities);

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-blue-600">
            <Activity size={18} />
            <span className="text-xs font-bold uppercase tracking-[0.16em]">
              Workspace overview
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Activity Timeline
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Track everything happening across your TaskFlow workspace.
          </p>
        </div>

        <button
          onClick={fetchActivities}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/15 transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Summary */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.04)] transition hover:border-blue-100 hover:shadow-md">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total Activities
            </p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ListChecks size={19} />
            </div>
          </div>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {activities.length}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Recorded workspace actions
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.04)] transition hover:border-blue-100 hover:shadow-md">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Latest Activity
            </p>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <CalendarClock size={19} />
            </div>
          </div>
          <h2 className="mt-3 text-lg font-semibold text-slate-900">
            {activities.length > 0
              ? formatDate(activities[0].createdAt)
              : "No activity yet"}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Most recently recorded action
          </p>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="text-sm text-slate-500">
            Loading activity timeline...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <AlertCircle size={21} />
          </div>
          <p className="mt-3 font-medium text-rose-700">{error}</p>
          <button
            onClick={fetchActivities}
            className="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && activities.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Activity size={27} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-800">
            No activities yet
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Project and task activities will appear here as your team works.
          </p>
        </div>
      )}

      {/* Timeline */}
      {!loading && !error && activities.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-8">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Recent Activities
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                A chronological record of workspace changes
              </p>
            </div>
            <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
              {activities.length} {activities.length === 1 ? "event" : "events"}
            </span>
          </div>

          <div className="space-y-8">
            {groupedActivities.map((monthGroup) => (
              <section key={monthGroup.month}>
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100">
                    <CalendarClock size={17} />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {monthGroup.month}
                  </h3>
                  <div className="h-px flex-1 bg-slate-100" />
                </div>

                <div className="space-y-5 pl-0 sm:pl-12">
                  {monthGroup.weeks.map((weekGroup) => (
                    <div key={`${monthGroup.month}-${weekGroup.week}`}>
                      <div className="mb-3">
                        <span className="rounded-full border border-blue-100 bg-blue-50/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                          {weekGroup.week}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                        {weekGroup.items.map((activity) => {
                          const style = actionStyles[activity.action] || {
                            label:
                              activity.action?.replaceAll("_", " ") || "Activity",
                            color: "bg-slate-100 text-slate-700 ring-slate-200",
                            icon: Activity,
                            iconColor: "text-slate-600",
                            iconBg: "bg-slate-100",
                          };
                          const Icon = style.icon;

                          return (
                            <article
                              key={activity.id}
                              className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_6px_18px_rgba(37,99,235,0.06)] sm:p-5"
                            >
                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.iconBg} ${style.iconColor} ring-1 ring-inset ring-black/[0.03]`}
                              >
                                <Icon size={18} strokeWidth={2} />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span
                                    className={`w-fit rounded-md px-2.5 py-1 text-[10px] font-bold tracking-wide ring-1 ring-inset ${style.color}`}
                                  >
                                    {style.label}
                                  </span>
                                  <span className="text-xs font-medium tabular-nums text-slate-400">
                                    {formatDate(activity.createdAt)}
                                  </span>
                                </div>

                                <p className="mt-3 break-words text-sm font-semibold leading-6 text-slate-800">
                                  {activity.description}
                                </p>

                                <p className="mt-2 text-xs text-slate-500">
                                  Performed by{" "}
                                  <span className="font-semibold text-slate-700">
                                    {activity.performedByName || "Unknown user"}
                                  </span>
                                </p>

                                {(activity.projectName || activity.taskTitle) && (
                                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                                    {activity.projectName && (
                                      <span className="inline-flex items-center gap-1.5">
                                        <FolderPlus size={13} className="text-blue-500" />
                                        <span className="font-medium text-slate-600">
                                          {activity.projectName}
                                        </span>
                                      </span>
                                    )}

                                    {activity.taskTitle && (
                                      <span className="inline-flex items-center gap-1.5">
                                        <ClipboardCheck size={13} className="text-blue-500" />
                                        <span className="font-medium text-slate-600">
                                          {activity.taskTitle}
                                        </span>
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ActivityLogs;
