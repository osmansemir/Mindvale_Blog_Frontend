/**
 * What to tell the user about a failed request, for screens that show it
 * themselves (see `skipErrorToast` in ./axios.js)
 */
export function getErrorMessage(error, fallback) {
  if (error.request && !error.response) {
    return "Network error. Please check your connection.";
  }
  const data = error.response?.data;
  return data?.errors?.[0]?.message || data?.message || fallback;
}
