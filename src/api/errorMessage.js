const SERVER_PROBLEM = "The server has a problem. Please try again later.";

/**
 * What to tell the user about a failed request, for screens that show it
 * themselves (see `skipErrorToast` in ./axios.js)
 */
export function getErrorMessage(error, fallback = SERVER_PROBLEM) {
  if (error.request && !error.response) {
    return "Network error. Please check your connection.";
  }
  // The API's own message for these says nothing to a user
  if (error.response?.status >= 500) return SERVER_PROBLEM;
  const data = error.response?.data;
  return data?.errors?.[0]?.message || data?.message || fallback;
}
