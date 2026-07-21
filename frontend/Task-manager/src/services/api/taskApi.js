import axiosClient from "./axiosClient";

export const listTasksRequest = (projectId) =>
  axiosClient.get(`/projects/${projectId}/tasks`);
export const createTaskRequest = (projectId, data) =>
  axiosClient.post(`/projects/${projectId}/tasks`, data);
export const getTaskRequest = (taskId) => axiosClient.get(`/tasks/${taskId}`);
export const updateTaskRequest = (taskId, data) =>
  axiosClient.put(`/tasks/${taskId}`, data);
export const updateTaskStatusRequest = (taskId, status, order) =>
  axiosClient.patch(`/tasks/${taskId}/status`, { status, order });
export const deleteTaskRequest = (taskId) => axiosClient.delete(`/tasks/${taskId}`);
export const addSubtaskRequest = (taskId, title) =>
  axiosClient.post(`/tasks/${taskId}/subtasks`, { title });
export const toggleSubtaskRequest = (taskId, subtaskId) =>
  axiosClient.patch(`/tasks/${taskId}/subtasks/${subtaskId}`);

export const uploadTaskAttachmentRequest = (taskId, formData, onUploadProgress) =>
  axiosClient.post(`/tasks/${taskId}/attachments`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress,
  });
export const deleteTaskAttachmentRequest = (taskId, attachmentId) =>
  axiosClient.delete(`/tasks/${taskId}/attachments/${attachmentId}`);

export const getActivityRequest = (taskId) => axiosClient.get(`/tasks/${taskId}/activity`);

export const listCommentsRequest = (taskId) => axiosClient.get(`/tasks/${taskId}/comments`);
export const createCommentRequest = (taskId, data) =>
  axiosClient.post(`/tasks/${taskId}/comments`, data);
export const updateCommentRequest = (taskId, commentId, content) =>
  axiosClient.put(`/tasks/${taskId}/comments/${commentId}`, { content });
export const deleteCommentRequest = (taskId, commentId) =>
  axiosClient.delete(`/tasks/${taskId}/comments/${commentId}`);
