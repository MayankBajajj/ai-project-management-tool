import axios from "axios";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api",
  withCredentials: true,
});

// Attached once from store/index.js to avoid a circular import between the
// axios client and the Redux store (the store needs this client for thunks).
export const attachUnauthorizedHandler = (onUnauthorized) => {
  axiosClient.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        onUnauthorized();
      }
      return Promise.reject(error);
    }
  );
};

export default axiosClient;
