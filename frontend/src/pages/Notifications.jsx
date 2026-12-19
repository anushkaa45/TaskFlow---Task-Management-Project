import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  CheckCheck,
  Trash2,
  Clock3,
  RefreshCw,
  Inbox,
  AlertCircle,
  CheckCircle2,
  X,
  LoaderCircle,
  MailOpen,
} from "lucide-react";

import {
  getMyNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "../services/notificationService";

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const TYPE_STYLES = {
  TASK_ASSIGNED: "bg-blue-50 text-blue-700 ring-blue-100",
  TASK_UPDATED: "bg-sky-50 text-sky-700 ring-sky-100",
  TASK_STATUS_CHANGED: "bg-indigo-50 text-indigo-700 ring-indigo-100",
  COMMENT_ADDED: "bg-cyan-50 text-cyan-700 ring-cyan-100",
  PROJECT_MEMBER_ADDED: "bg-blue-50 text-blue-700 ring-blue-100",
};

function SummaryCard({ label, value, description, icon: Icon, iconClass }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        </div>
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconClass}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [actionLoading, setActionLoading] = useState(null);

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getMyNotifications();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load notifications. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.read).length,
    [notifications]
  );

  const handleMarkAsRead = async (id) => {
    setError("");
    setSuccess("");

    try {
      setActionLoading(id);
      const updated = await markNotificationAsRead(id);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === id
            ? (updated || { ...notification, read: true })
            : notification
        )
      );
      setSuccess("Notification marked as read.");
    } catch (err) {
      setError(getErrorMessage(err, "Could not mark notification as read."));
    } finally {
      setActionLoading(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    setError("");
    setSuccess("");

    try {
      setActionLoading("all");
      await markAllNotificationsAsRead();
      setNotifications((previous) =>
        previous.map((notification) => ({ ...notification, read: true }))
      );
      setSuccess("All notifications marked as read.");
    } catch (err) {
      setError(getErrorMessage(err, "Could not mark all notifications as read."));
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?"
    );
    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      setActionLoading(id);
      await deleteNotification(id);
      setNotifications((previous) =>
        previous.filter((notification) => notification.id !== id)
      );
      setSuccess("Notification deleted.");
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete notification."));
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-7 pb-8">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-700" />
            Workspace updates
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Notifications
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Stay informed about tasks, projects, and team activity.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchNotifications}
          disabled={loading || actionLoading !== null}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </section>

      {/* Summary */}
      <section className="grid gap-4 sm:grid-cols-2">
        <SummaryCard
          label="Total Notifications"
          value={notifications.length}
          description="All workspace updates"
          icon={Bell}
          iconClass="bg-blue-50 text-blue-700"
        />
        <SummaryCard
          label="Unread Notifications"
          value={unreadCount}
          description="Updates waiting for your attention"
          icon={MailOpen}
          iconClass="bg-sky-50 text-sky-700"
        />
      </section>

      {/* Feedback */}
      {success && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 size={17} />
          {success}
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss success message"
            className="ml-auto rounded-md p-1 hover:bg-emerald-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <p className="flex-1">{error}</p>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className="rounded-md p-1 hover:bg-red-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* List heading and bulk action */}
      <section className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Recent Activity</h2>
          <p className="mt-1 text-sm text-slate-500">
            Your latest workspace notifications.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={actionLoading !== null}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
          >
            {actionLoading === "all" ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <CheckCheck size={17} />
            )}
            Mark all as read
          </button>
        )}
      </section>

      {/* Loading */}
      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
          <LoaderCircle size={28} className="mx-auto animate-spin text-blue-700" />
          <p className="mt-3 text-sm font-medium text-slate-600">
            Loading your notifications...
          </p>
        </div>
      )}

      {/* Empty state */}
      {!loading && notifications.length === 0 && !error && (
        <div className="rounded-2xl border border-dashed border-blue-200 bg-blue-50/40 px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-blue-700 shadow-sm">
            <Inbox size={30} />
          </div>
          <h3 className="mt-5 text-lg font-bold text-slate-900">
            You're all caught up
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            New workspace notifications will appear here.
          </p>
        </div>
      )}

      {/* Notification cards */}
      {!loading && notifications.length > 0 && (
        <div className="space-y-3">
          {notifications.map((notification) => {
            const isBusy = actionLoading === notification.id;
            const typeLabel =
              notification.type?.replaceAll("_", " ") || "Notification";

            return (
              <article
                key={notification.id}
                className={`flex flex-col gap-4 rounded-2xl border p-4 transition hover:shadow-md sm:flex-row sm:items-start sm:p-5 ${
                  notification.read
                    ? "border-slate-200 bg-white"
                    : "border-blue-200 bg-blue-50/40"
                }`}
              >
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
                  TYPE_STYLES[notification.type] || "bg-slate-100 text-slate-600 ring-slate-200"
                }`}>
                  <Bell size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      {typeLabel}
                    </h3>
                    {!notification.read && (
                      <span className="rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                        Unread
                      </span>
                    )}
                  </div>

                  <p className="mt-2 break-words text-sm leading-6 text-slate-600">
                    {notification.message || "You have a new workspace update."}
                  </p>

                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-400">
                    <Clock3 size={13} />
                    {formatDate(notification.createdAt)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-end sm:self-start">
                  {!notification.read && (
                    <button
                      type="button"
                      onClick={() => handleMarkAsRead(notification.id)}
                      disabled={actionLoading !== null}
                      title="Mark as read"
                      aria-label={`Mark ${typeLabel} as read`}
                      className="rounded-lg p-2.5 text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isBusy ? (
                        <LoaderCircle size={18} className="animate-spin" />
                      ) : (
                        <CheckCheck size={18} />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(notification.id)}
                    disabled={actionLoading !== null}
                    title="Delete notification"
                    aria-label={`Delete ${typeLabel}`}
                    className="rounded-lg p-2.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isBusy ? (
                      <LoaderCircle size={18} className="animate-spin" />
                    ) : (
                      <Trash2 size={18} />
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
