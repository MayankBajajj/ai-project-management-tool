import axiosClient from "./axiosClient";

export const createInviteRequest = (projectId, data) =>
  axiosClient.post(`/projects/${projectId}/invites`, data);
export const getInviteRequest = (token) => axiosClient.get(`/invites/${token}`);
