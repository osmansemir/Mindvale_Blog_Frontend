import axios from "axios";
import { toast } from "sonner";
import { TOO_LARGE } from "./errorMessage";

const API_URL =
  import.meta.env.VITE_API_BASE_URL || "https://mindvale-api.onrender.com/api";

// Leaving the editor after a failed save would lose the text
const isSavingInEditor = (config) =>
  ["post", "put"].includes(config?.method) &&
  /^\/articles\/(new|edit\/)/.test(window.location.pathname);

const api = axios.create({
  baseURL: API_URL, //  backend URL
});
api.defaults.withCredentials = true;

// Request interceptor - Attach JWT token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor - Handle common errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Requests with `skipErrorToast` have a caller that shows the failure
    // itself. An expired session is always handled here.
    if (error.config?.skipErrorToast && error.response?.status !== 401) {
      return Promise.reject(error);
    }

    // Handle different error status codes
    if (error.response) {
      const { status, data } = error.response;

      switch (status) {
        case 400:
          // Bad Request - Validation errors
          if (import.meta.env.DEV) {
            console.error("Validation error:", data);
          }
          // Show first validation error if available
          if (
            data.errors &&
            Array.isArray(data.errors) &&
            data.errors.length > 0
          ) {
            toast.error(data.errors[0].message || "Validation error");
          } else if (data.message) {
            toast.error(data.message);
          }
          break;

        case 401:
          // Unauthorized - Invalid or expired token
          if (import.meta.env.DEV) {
            console.error("Unauthorized: Invalid or expired token");
          }

          // Clear token and redirect to login
          localStorage.removeItem("token");
          delete api.defaults.headers.common["Authorization"];

          if (isSavingInEditor(error.config)) {
            toast.error(
              "Session expired. Sign in again in another tab, then save here.",
              { duration: Infinity, closeButton: true },
            );
            break;
          }
          toast.error("Session expired. Please Sign In again.");

          // Redirect to login page if not already there
          if (
            window.location.pathname !== "/sign-in" &&
            window.location.pathname !== "/sign-up"
          ) {
            setTimeout(() => {
              window.location.href = "/sign-in";
            }, 1000);
          }
          break;

        case 403:
          // Forbidden - Insufficient permissions
          if (import.meta.env.DEV) {
            console.error("Forbidden: Insufficient permissions");
          }
          toast.error(
            data.message ||
              "Access denied. You don't have permission to perform this action.",
          );
          break;

        case 404:
          // Not found
          if (import.meta.env.DEV) {
            console.error("Not found:", data.message || "Resource not found");
          }
          toast.error(data.message || "Resource not found");
          break;

        case 429: {
          // Rate limit exceeded. The API's message says when to try again.
          const retryMessage =
            data.message || "Too many requests. Please try again later.";

          if (import.meta.env.DEV) {
            console.error(retryMessage);
          }

          toast.warning(retryMessage, {
            duration: 5000,
          });
          break;
        }

        case 500:
          // Internal server error
          if (import.meta.env.DEV) {
            console.error(
              "Server error:",
              data.message || "Internal server error",
            );
          }
          // The API's message for it is plain and has no details
          toast.error(data.message || "Server error. Please try again later.");
          break;

        case 413:
          // The API takes bodies up to 512 KB
          toast.error(TOO_LARGE);
          break;

        default:
          if (import.meta.env.DEV) {
            console.error("API Error:", data.message || "An error occurred");
          }
          toast.error(data.message || "An unexpected error occurred");
      }
    } else if (error.request) {
      // Request was made but no response received
      if (import.meta.env.DEV) {
        console.error("Network error: No response from server");
      }
      toast.error("Network error. Please check your connection.");
    } else {
      // Something else happened
      if (import.meta.env.DEV) {
        console.error("Error:", error.message);
      }
      toast.error(error.message || "An unexpected error occurred");
    }

    return Promise.reject(error);
  },
);

export default api;
