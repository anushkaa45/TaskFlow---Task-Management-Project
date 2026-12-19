
import api from "./api";

// Get all notifications for the logged-in user
export const getMyNotifications = async () => {
  const { data } = await api.get("/notifications/me");
  return data;
};

// Get unread notifications
export const getUnreadNotifications = async () => {
  const { data } = await api.get("/notifications/me/unread");
  return data;
};

// Get unread notification count
export const getUnreadCount = async () => {
  const { data } = await api.get(
    "/notifications/me/unread/count"
  );

  return data;
};

// Mark a notification as read
export const markNotificationAsRead = async (notificationId) => {
  const { data } = await api.patch(
    `/notifications/${notificationId}/read`
  );

  return data;
};

// Mark all notifications as read
export const markAllNotificationsAsRead = async () => {
  await api.patch("/notifications/me/read-all");
};

// Delete a notification
export const deleteNotification = async (notificationId) => {
  await api.delete(`/notifications/${notificationId}`);
};
