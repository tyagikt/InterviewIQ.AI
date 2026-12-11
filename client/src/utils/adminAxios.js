import axios from "axios";
import { API_BASE_URL } from "./axios";

let memoryCsrfToken = "";

export function setAdminCsrfToken(token) {
  memoryCsrfToken = token || "";
}

export function clearAdminCsrfToken() {
  memoryCsrfToken = "";
}

const adminAxios = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
});

adminAxios.interceptors.request.use((config) => {
  const method = (config.method || "get").toLowerCase();
  if (["post", "put", "patch", "delete"].includes(method) && memoryCsrfToken) {
    config.headers["X-CSRF-Token"] = memoryCsrfToken;
  }
  return config;
});

adminAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearAdminCsrfToken();
    }
    return Promise.reject(error);
  }
);

export default adminAxios;
