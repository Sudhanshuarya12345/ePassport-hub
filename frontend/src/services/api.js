import axios from "axios";

const getDefaultApiBaseUrl = () => {
  if (typeof window !== "undefined") {
    const host = String(window.location.hostname || "").toLowerCase();
    if (host.endsWith("vercel.app")) {
      return "https://epassport-hub.onrender.com/api";
    }
  }

  return "http://localhost:5000/api";
};

const normalizeApiBaseUrl = (url) => {
  const fallback = getDefaultApiBaseUrl();
  const normalized = String(url || fallback).trim().replace(/\/+$/, "");

  if (!normalized) {
    return fallback;
  }

  return /\/api$/i.test(normalized) ? normalized : `${normalized}/api`;
};

const apiBaseUrl = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);

if (import.meta.env.PROD && !import.meta.env.VITE_API_URL) {
  console.warn("VITE_API_URL is missing in production. Falling back to inferred API base URL:", apiBaseUrl);
}

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
});

// Request interceptor – attach JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor – handle 401 (session expired), network errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Auto-logout on 401 (expired token, invalid token)
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      // Don't redirect if already on login page
      if (currentPath !== "/login" && currentPath !== "/") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      }
    }

    // Network error (no response from server)
    if (!error.response) {
      if (error.code === "ECONNABORTED") {
        error.message = "Server is taking too long to respond. Please wait a moment and try again.";
      } else {
        error.message = "Network error. Unable to reach server. Please check deployment URL and try again.";
      }
    }

    return Promise.reject(error);
  }
);

export default api;
