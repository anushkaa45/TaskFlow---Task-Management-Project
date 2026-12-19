import { useCallback, useEffect, useMemo, useState } from "react";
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
  CalendarDays,
  ListChecks,
  AlertCircle,
  Loader2,
} from "lucide-react";

import api from "../services/api";

// ------------------------------------------
// Activity action styles
// ------------------------------------------

const ACTION_STYLES = {
  PROJECT_CREATED: {
    label: "Project Created",
    color: "bg-blue-50 text-blue-700 ring-blue-100",
    icon: FolderPlus,
    iconColor: "text-blue-700",
    iconBg: "bg-blue-50",
  },
  PROJECT_DELETED: {
    label: "Project Deleted",
    color: "bg-rose-50 text-rose-700 ring-rose-100",
    icon: FolderX,
    iconColor: "text-rose-700",
    iconBg: "bg-rose-50",
  },
  PROJECT_MEMBER_ADDED: {
    label: "Member Added",
    color: "bg-sky-50 text-sky-700 ring-sky-100",
    icon: UserPlus,
    iconColor: "text-sky-700",
    iconBg: "bg-sky-50",
  },
  PROJECT_MEMBER_REMOVED: {
    label: "Member Removed",
    color: "bg-amber-50 text-amber-700 ring-amber-100",
    icon: UserMinus,
    iconColor: "text-amber-700",
    iconBg: "bg-amber-50",
  },
  TASK_CREATED: {
    label: "Task Created",
    color: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    icon: CheckCircle2,
    iconColor: "text-emerald-700",
    iconBg: "bg-emerald-50",
  },
  TASK_ASSIGNED: {
    label: "Task Assigned",
    color: "bg-blue-50 text-blue-700 ring-blue-100",
    icon: ClipboardCheck,
    iconColor: "text-blue-700",
    iconBg: "bg-blue-50",
  },
  TASK_UPDATED: {
    label: "Task Updated",
    color: "bg-sky-50 text-sky-700 ring-sky-100",
    icon: Pencil,
    iconColor: "text-sky-700",
    iconBg: "bg-sky-50",
  },
  TASK_STATUS_CHANGED: {
    label: "Status Changed",
    color: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    icon: RefreshCw,
    iconColor: "text-indigo-700",
    iconBg: "bg-indigo-50",
  },
  TASK_DELETED: {
    label: "Task Deleted",
    color: "bg-rose-50 text-rose-700 ring-rose-100",
    icon: Trash2,
    iconColor: "text-rose-700",
    iconBg: "bg-rose-50",
  },
  TASK_COMMENT_ADDED: {
    label: "Comment Added",
    color: "bg-sky-50 text-sky-700 ring-sky-100",
    icon: MessageSquare,
    iconColor: "text-sky-700",
    iconBg: "bg-sky-50",
  },
  TASK_COMMENT_DELETED: {
    label: "Comment Deleted",
    color: "bg-rose-50 text-rose-700 ring-rose-100",
    icon: MessageSquare,
    iconColor: "text-rose-700",
    iconBg: "bg-rose-50",
  },
  TASK_COMMENT_UPDATED: {
    label: "Comment Updated",
    color: "bg-teal-50 text-teal-700 ring-teal-100",
    icon: MessageSquare,
    iconColor: "text-teal-700",
    iconBg: "bg-teal-50",
  },
};

const DEFAULT_ACTION_STYLE = {
  label: "Activity",
  color: "bg-slate-100 text-slate-700 ring-slate-200",
  icon: Activity,
  iconColor: "text-slate-600",
  iconBg: "bg-slate-100",
};

// ------------------------------------------
// Date helpers
// ------------------------------------------

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = parseDate(value);
  if (!date) return "Date unavailable";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatWeekRange(start, end) {
  const sameMonth =
    start.getMonth() === end.getMonth() &&
    start.getFullYear() === end.getFullYear();

  const startLabel = start.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });

  const endLabel = end.toLocaleDateString("en-IN", {
    day: "numeric",
    ...(sameMonth ? {} : { month: "short" }),
    year: "numeric",
  });

  return `${startLabel} – ${endLabel}`;
}

function getWeekStart(date) {
  const start = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

  // Monday is the first day of the week.
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// ------------------------------------------
// Timeline grouping
// ------------------------------------------

function groupActivitiesByMonthAndWeek(activities) {
  const sorted = [...activities].sort((a, b) => {
    return (
      (parseDate(b.createdAt)?.getTime() || 0) -
      (parseDate(a.createdAt)?.getTime() || 0)
    );
  });

  const months = new Map();

  sorted.forEach((activity) => {
    const date = parseDate(activity.createdAt);
    if (!date) return;

    const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
    if (!months.has(monthKey)) {
      months.set(monthKey, {
        key: monthKey,
        label: date.toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        }),
        weeks: new Map(),
        count: 0,
      });
    }

    const month = months.get(monthKey);
    const weekStart = getWeekStart(date);
    const weekKey = getDateKey(weekStart);

    if (!month.weeks.has(weekKey)) {
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      month.weeks.set(weekKey, {
        key: weekKey,
        start: weekStart,
        end: weekEnd,
        activities: [],
      });
    }

    month.weeks.get(weekKey).activities.push(activity);
    month.count += 1;
  });

  return Array.from(months.values()).map((month) => ({
    ...month,
    weeks: Array.from(month.weeks.values()).sort(
      (a, b) => b.start.getTime() - a.start.getTime()
    ),
  }));
}

// ------------------------------------------
// Reusable UI components
// ------------------------------------------

function SummaryCard({ title, value, description, icon: Icon, tone }) {
  const tones = {
    blue: "bg-blue-50 text-blue-700",
    sky: "bg-sky-50 text-sky-700",
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-500">{title}</p>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone] || tones.blue}`}>
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-400">{description}</p>
    </article>
  );
}

function ActivityCard({ activity }) {
  const style = ACTION_STYLES[activity.action] || {
    ...DEFAULT_ACTION_STYLE,
    label:
      String(activity.action || "Activity")
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (letter) => letter.toUpperCase()),
  };

  const Icon = style.icon;

  return (
    <article className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 transition duration-200 hover:border-blue-200 hover:bg-blue-50/20 hover:shadow-sm sm:gap-4 sm:p-5">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.iconBg} ${style.iconColor}`}>
        <Icon size={18} strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className={`w-fit rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wide ring-1 ring-inset ${style.color}`}>
            {style.label}
          </span>
          <span className="text-xs font-medium tabular-nums text-slate-400">
            {formatDate(activity.createdAt)}
          </span>
        </div>

        <p className="mt-3 break-words text-sm font-semibold leading-6 text-slate-800 sm:text-base">
          {activity.description || "An activity was recorded."}
        </p>

        <p className="mt-2 text-sm text-slate-500">
          Performed by{" "}
          <span className="font-semibold text-slate-700">
            {activity.performedByName || "Unknown user"}
          </span>
        </p>

        {(activity.projectName || activity.taskTitle) && (
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {activity.projectName && (
              <span className="inline-flex items-center gap-1.5">
                <FolderPlus size={13} className="text-slate-400" />
                Project: {activity.projectName}
              </span>
            )}
            {activity.taskTitle && (
              <span className="inline-flex items-center gap-1.5">
                <ClipboardCheck size={13} className="text-slate-400" />
                Task: {activity.taskTitle}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function LoadingState() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
      <Loader2 className="mx-auto animate-spin text-blue-600" size={34} />
      <p className="mt-4 text-sm font-semibold text-slate-700">
        Loading activity timeline...
      </p>
      <p className="mt-1 text-xs text-slate-400">
        Fetching your workspace activity.
      </p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
        <Activity size={27} />
      </div>
      <h2 className="mt-4 text-xl font-bold text-slate-800">
        No activities yet
      </h2>
      <p className="mt-2 text-sm text-slate-500">
        Project and task activities will appear here as your team works.
      </p>
    </div>
  );
}

// ------------------------------------------
// Main Activity Logs page
// ------------------------------------------

export default function ActivityLogs() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/activity-logs");
      setActivities(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Activity logs error:", err);

      const status = err.response?.status;
      if (status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (status === 403) {
        setError("You do not have permission to view these activities.");
      } else {
        setError(
          err.response?.data?.message ||
            "Unable to load activity logs. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const groupedActivities = useMemo(
    () => groupActivitiesByMonthAndWeek(activities),
    [activities]
  );

  const latestActivity = useMemo(() => {
    return [...activities].sort(
      (a, b) =>
        (parseDate(b.createdAt)?.getTime() || 0) -
        (parseDate(a.createdAt)?.getTime() || 0)
    )[0];
  }, [activities]);

  return (
    <div className="space-y-7 pb-6">
      {/* Page heading */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-blue-700">
            <Activity size={18} />
            <span className="text-xs font-bold uppercase tracking-[0.16em]">
              Workspace overview
            </span>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Activity Timeline
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Track everything happening across your TaskFlow workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchActivities}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </section>

      {/* Summary cards */}
      <section className="grid gap-4 sm:grid-cols-2">
        <SummaryCard
          title="Total Activities"
          value={activities.length.toLocaleString("en-IN")}
          description="Recorded workspace actions"
          icon={ListChecks}
          tone="blue"
        />

        <SummaryCard
          title="Latest Activity"
          value={latestActivity ? formatDate(latestActivity.createdAt) : "—"}
          description="Most recently recorded action"
          icon={CalendarClock}
          tone="sky"
        />
      </section>

      {/* Loading and error states */}
      {loading && <LoadingState />}

      {!loading && error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 text-rose-700">
            <AlertCircle size={21} />
          </div>
          <p className="mt-3 text-sm font-semibold text-rose-700">{error}</p>
          <button
            type="button"
            onClick={fetchActivities}
            className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && activities.length === 0 && <EmptyState />}

      {/* Month and week timeline */}
      {!loading && !error && activities.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Recent Activities
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                A chronological record of workspace changes, grouped by month and week.
              </p>
            </div>

            <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
              {activities.length} {activities.length === 1 ? "event" : "events"}
            </span>
          </div>

          <div className="space-y-8">
            {groupedActivities.map((month) => (
              <section key={month.key} className="space-y-4">
                {/* Month heading */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-blue-700 shadow-sm ring-1 ring-blue-100">
                      <CalendarDays size={19} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">
                        {month.label}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Monthly activity summary
                      </p>
                    </div>
                  </div>

                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-100">
                    {month.count} {month.count === 1 ? "activity" : "activities"}
                  </span>
                </div>

                {/* Weeks within this month */}
                <div className="space-y-5 pl-1 sm:pl-3">
                  {month.weeks.map((week, weekIndex) => (
                    <div key={week.key} className="space-y-3">
                      <div className="flex items-center gap-3">
                        <span className="h-px flex-1 bg-slate-200" />

                        <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 rounded-full bg-slate-100 px-3 py-1.5">
                          <CalendarClock size={13} className="text-slate-500" />
                          <span className="text-xs font-semibold text-slate-600">
                            Week {month.weeks.length - weekIndex}
                          </span>
                          <span className="text-xs text-slate-400">
                            {formatWeekRange(week.start, week.end)}
                          </span>
                        </div>

                        <span className="h-px flex-1 bg-slate-200" />
                      </div>

                      <div className="grid gap-3">
                        {week.activities.map((activity, index) => (
                          <ActivityCard
                            key={activity.id ?? `${week.key}-${index}`}
                            activity={activity}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>
      )}

      <div className="flex items-center gap-2 pb-2 text-xs text-slate-400">
        <Activity size={14} />
        Activity information is fetched from your TaskFlow backend.
      </div>
    </div>
  );
}
