import axios from "axios";

export const API_BASE_URL =
  import.meta.env?.VITE_SERVER_URL?.trim().replace(/\/$/, "") ||
  (import.meta.env?.PROD
    ? "https://interviewiq-ai.onrender.com"
    : "http://localhost:8000");

const instance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
});

instance.interceptors.request.use((config) => {
  const reqUrl = config.url || "";
  if (reqUrl.includes("/api/auth/google")) {
    return config;
  }

  const existingAuth =
    config.headers?.get?.("Authorization") ||
    config.headers?.Authorization ||
    config.headers?.authorization;

  if (!existingAuth) {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const reqUrl = error.config?.url || "";
      if (!reqUrl.includes("/api/auth/")) {
        localStorage.removeItem("token");
      }
    }
    return Promise.reject(error);
  }
);

export default instance;
