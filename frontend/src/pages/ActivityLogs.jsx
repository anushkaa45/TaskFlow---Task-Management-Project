
import { useEffect, useState } from "react";
import api from "../services/api";

const actionStyles = {
  PROJECT_CREATED: {
    label: "Project Created",
    color: "bg-purple-100 text-purple-700",
    icon: "📁",
  },
  PROJECT_DELETED: {
    label: "Project Deleted",
    color: "bg-red-100 text-red-700",
    icon: "🗑️",
  },
  PROJECT_MEMBER_ADDED: {
    label: "Member Added",
    color: "bg-blue-100 text-blue-700",
    icon: "👤",
  },
  PROJECT_MEMBER_REMOVED: {
    label: "Member Removed",
    color: "bg-orange-100 text-orange-700",
    icon: "👥",
  },
  TASK_CREATED: {
    label: "Task Created",
    color: "bg-green-100 text-green-700",
    icon: "✓",
  },
  TASK_ASSIGNED: {
    label: "Task Assigned",
    color: "bg-indigo-100 text-indigo-700",
    icon: "📌",
  },
  TASK_UPDATED: {
    label: "Task Updated",
    color: "bg-cyan-100 text-cyan-700",
    icon: "✏️",
  },
  TASK_STATUS_CHANGED: {
    label: "Status Changed",
    color: "bg-amber-100 text-amber-700",
    icon: "🔄",
  },
  TASK_DELETED: {
    label: "Task Deleted",
    color: "bg-red-100 text-red-700",
    icon: "🗑️",
  },
};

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
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Activity Timeline
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Track everything happening across your TaskFlow workspace.
          </p>
        </div>

        <button
          onClick={fetchActivities}
          disabled={loading}
          className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-3 font-semibold text-white shadow-md transition hover:opacity-90 disabled:opacity-60"
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      {/* Summary */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Total Activities
          </p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            {activities.length}
          </h2>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Latest Activity
          </p>
          <h2 className="mt-2 text-lg font-semibold text-slate-900">
            {activities.length > 0
              ? formatDate(activities[0].createdAt)
              : "No activity yet"}
          </h2>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
          <p className="text-slate-500">Loading activity timeline...</p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-medium text-red-700">{error}</p>
          <button
            onClick={fetchActivities}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && activities.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
          <div className="mb-4 text-5xl">📋</div>
          <h2 className="text-xl font-bold text-slate-800">
            No activities yet
          </h2>
          <p className="mt-2 text-slate-500">
            Project and task activities will appear here as your team works.
          </p>
        </div>
      )}

      {/* Timeline */}
      {!loading && !error && activities.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <h2 className="mb-7 text-lg font-bold text-slate-800">
            Recent Activities
          </h2>

          <div className="space-y-7">
            {activities.map((activity, index) => {
              const style = actionStyles[activity.action] || {
                label: activity.action?.replaceAll("_", " ") || "Activity",
                color: "bg-slate-100 text-slate-700",
                icon: "•",
              };

              return (
                <div key={activity.id} className="relative flex gap-4">

                  {/* Timeline line */}
                  {index !== activities.length - 1 && (
                    <div className="absolute left-5 top-12 h-full w-px bg-slate-200" />
                  )}

                  {/* Icon */}
                  <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-lg text-white shadow-md">
                    {style.icon}
                  </div>

                  {/* Activity details */}
                  <div className="min-w-0 flex-1 pb-2">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <span
                        className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${style.color}`}
                      >
                        {style.label}
                      </span>

                      <span className="text-xs text-slate-400">
                        {formatDate(activity.createdAt)}
                      </span>
                    </div>

                    <p className="mt-3 font-semibold text-slate-800">
                      {activity.description}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      By{" "}
                      <span className="font-medium text-slate-700">
                        {activity.performedByName || "Unknown user"}
                      </span>
                    </p>

                    {activity.projectName && (
                      <p className="mt-1 text-sm text-slate-500">
                        Project: {activity.projectName}
                      </p>
                    )}

                    {activity.taskTitle && (
                      <p className="mt-1 text-sm text-slate-500">
                        Task: {activity.taskTitle}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default ActivityLogs;
