import axiosClient from "./axiosClient";

export const listConversationsRequest = () => axiosClient.get("/chat/conversations");
export const listMessagesRequest = (conversationId, before) =>
  axiosClient.get(`/chat/conversations/${conversationId}/messages`, { params: { before } });
export const markConversationReadRequest = (conversationId) =>
  axiosClient.post(`/chat/conversations/${conversationId}/read`);
export const startDmRequest = (userId) => axiosClient.post(`/chat/dm/${userId}`);
export const createGroupRequest = (projectId, { name, memberIds }) =>
  axiosClient.post(`/projects/${projectId}/chat/groups`, { name, memberIds });
export const uploadChatFileRequest = (formData) =>
  axiosClient.post("/chat/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
