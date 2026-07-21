import axiosClient from "./axiosClient";

export const listMembersRequest = (projectId) =>
  axiosClient.get(`/projects/${projectId}/members`);
export const addMemberRequest = (projectId, data) =>
  axiosClient.post(`/projects/${projectId}/members`, data);
export const changeRoleRequest = (projectId, memberId, role) =>
  axiosClient.put(`/projects/${projectId}/members/${memberId}`, { role });
export const removeMemberRequest = (projectId, memberId) =>
  axiosClient.delete(`/projects/${projectId}/members/${memberId}`);
