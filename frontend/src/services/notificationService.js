
import api from "./api";

// Get all notifications of logged-in user
export const getMyNotifications = async () => {
  const response = await api.get("/notifications/me");
  return response.data;
};

// Get unread notifications
export const getUnreadNotifications = async () => {
  const response = await api.get("/notifications/me/unread");
  return response.data;
};

// Get unread notification count
export const getUnreadCount = async () => {
  const response = await api.get("/notifications/me/unread/count");
  return response.data;
};

// Mark one notification as read
export const markNotificationAsRead = async (notificationId) => {
  const response = await api.patch(
    `/notifications/${notificationId}/read`
  );
  return response.data;
};

// Mark all notifications as read
export const markAllNotificationsAsRead = async () => {
  await api.patch("/notifications/me/read-all");
};

// Delete notification
export const deleteNotification = async (notificationId) => {
  await api.delete(`/notifications/${notificationId}`);
};
