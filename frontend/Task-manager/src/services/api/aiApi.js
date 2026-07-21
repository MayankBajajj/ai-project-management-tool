import axiosClient from "./axiosClient";

export const sendChatMessage = ({ message, projectId }) =>
  axiosClient.post("/ai/chat", { message, projectId });

export const getChatHistory = (projectId) =>
  axiosClient.get("/ai/chat/history", { params: projectId ? { projectId } : {} });

export const getMyPriorities = () => axiosClient.get("/ai/my-priorities");
