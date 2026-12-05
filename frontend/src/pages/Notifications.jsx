
import { useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  Trash2,
  Clock,
  RefreshCw,
  Inbox,
  AlertCircle,
} from "lucide-react";

import {
  getMyNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "../services/notificationService";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(null);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getMyNotifications();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
      setError(
        err.response?.data?.message ||
        "Unable to load notifications. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  const handleMarkAsRead = async (id) => {
    try {
      setActionLoading(id);

      const updated = await markNotificationAsRead(id);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === id ? updated : notification
        )
      );
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
      alert("Could not mark notification as read.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setActionLoading("all");

      await markAllNotificationsAsRead();

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          read: true,
        }))
      );
    } catch (err) {
      console.error("Failed to mark all as read:", err);
      alert("Could not mark all notifications as read.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(id);

      await deleteNotification(id);

      setNotifications((previous) =>
        previous.filter((notification) => notification.id !== id)
      );
    } catch (err) {
      console.error("Failed to delete notification:", err);
      alert("Could not delete notification.");
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getNotificationStyle = (type) => {
    const styles = {
      TASK_ASSIGNED: "bg-blue-100 text-blue-600",
      TASK_UPDATED: "bg-amber-100 text-amber-600",
      COMMENT_ADDED: "bg-purple-100 text-purple-600",
      PROJECT_MEMBER_ADDED: "bg-indigo-100 text-indigo-600",
    };

    return styles[type] || "bg-slate-100 text-slate-600";
  };

  return (
    <div className="mx-auto max-w-5xl space-y-7">

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-indigo-600">
            <Bell size={20} />
            <span className="text-sm font-semibold">
              Activity Center
            </span>
          </div>

          <h1 className="text-3xl font-extrabold text-slate-800">
            Notifications
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Stay updated with everything happening in your workspace.
          </p>
        </div>

        <button
          onClick={fetchNotifications}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-600 to-violet-600 p-6 text-white shadow-lg">
          <p className="text-sm font-medium text-indigo-100">
            Total Notifications
          </p>
          <h2 className="mt-3 text-4xl font-extrabold">
            {notifications.length}
          </h2>
          <p className="mt-2 text-sm text-indigo-100">
            All your workspace updates
          </p>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Unread Notifications
          </p>
          <h2 className="mt-3 text-4xl font-extrabold text-amber-500">
            {unreadCount}
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Updates waiting for your attention
          </p>
        </div>
      </div>

      {/* Notification List Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Recent Activity
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Your latest notifications
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            disabled={actionLoading !== null}
            className="flex items-center gap-2 self-start rounded-xl bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-100 disabled:opacity-50 sm:self-auto"
          >
            <CheckCheck size={17} />
            Mark all as read
          </button>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <RefreshCw
            className="mx-auto animate-spin text-indigo-600"
            size={30}
          />
          <p className="mt-4 text-sm text-slate-500">
            Loading your notifications...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <AlertCircle className="mx-auto text-red-500" size={30} />
          <p className="mt-3 font-semibold text-red-700">{error}</p>
          <button
            onClick={fetchNotifications}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && notifications.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
            <Inbox size={30} />
          </div>

          <h3 className="mt-5 text-lg font-bold text-slate-800">
            You're all caught up!
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            New workspace notifications will appear here.
          </p>
        </div>
      )}

      {/* Notification Cards */}
      {!loading && !error && notifications.length > 0 && (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`group flex flex-col gap-4 rounded-2xl border p-5 transition hover:shadow-md sm:flex-row sm:items-start ${
                notification.read
                  ? "border-slate-200 bg-white"
                  : "border-indigo-200 bg-indigo-50/50"
              }`}
            >
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${getNotificationStyle(
                  notification.type
                )}`}
              >
                <Bell size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-slate-800">
                    {notification.type?.replaceAll("_", " ") ||
                      "Notification"}
                  </h3>

                  {!notification.read && (
                    <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-bold text-indigo-600">
                      New
                    </span>
                  )}
                </div>

                <p className="mt-2 break-words text-sm leading-6 text-slate-600">
                  {notification.message}
                </p>

                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
                  <Clock size={13} />
                  {formatDate(notification.createdAt)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {!notification.read && (
                  <button
                    onClick={() => handleMarkAsRead(notification.id)}
                    disabled={actionLoading !== null}
                    title="Mark as read"
                    className="rounded-lg p-2.5 text-indigo-600 transition hover:bg-indigo-100 disabled:opacity-50"
                  >
                    <CheckCheck size={19} />
                  </button>
                )}

                <button
                  onClick={() => handleDelete(notification.id)}
                  disabled={actionLoading !== null}
                  title="Delete notification"
                  className="rounded-lg p-2.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                >
                  <Trash2 size={19} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
