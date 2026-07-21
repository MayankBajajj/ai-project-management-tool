import axiosClient from "./axiosClient";

export const createProjectRequest = (data) => axiosClient.post("/projects", data);
export const listMyProjectsRequest = () => axiosClient.get("/projects/mine");
export const getProjectRequest = (projectId) => axiosClient.get(`/projects/${projectId}`);
export const updateProjectRequest = (projectId, data) =>
  axiosClient.put(`/projects/${projectId}`, data);
export const deleteProjectRequest = (projectId) =>
  axiosClient.delete(`/projects/${projectId}`);

export const listProjectFilesRequest = (projectId) =>
  axiosClient.get(`/projects/${projectId}/files`);
export const uploadProjectFileRequest = (projectId, formData) =>
  axiosClient.post(`/projects/${projectId}/files`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const deleteProjectFileRequest = (projectId, fileId) =>
  axiosClient.delete(`/projects/${projectId}/files/${fileId}`);
