import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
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
      error.message = "Network error. Please check your connection and try again.";
    }

    return Promise.reject(error);
  }
);

export default api;
