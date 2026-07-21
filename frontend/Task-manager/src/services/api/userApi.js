import axiosClient from "./axiosClient";

export const updateProfileRequest = (data) => axiosClient.put("/users/profile", data);
export const uploadAvatarRequest = (formData) =>
  axiosClient.post("/users/avatar", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const searchUsersRequest = (query) =>
  axiosClient.get("/users/search", { params: { q: query } });
