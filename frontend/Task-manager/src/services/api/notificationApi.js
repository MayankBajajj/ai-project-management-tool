import axiosClient from "./axiosClient";

export const listNotificationsRequest = () => axiosClient.get("/notifications");
export const getUnreadCountRequest = () => axiosClient.get("/notifications/unread-count");
export const markNotificationReadRequest = (notificationId) =>
  axiosClient.post(`/notifications/${notificationId}/read`);
export const markAllNotificationsReadRequest = () => axiosClient.post("/notifications/read-all");
