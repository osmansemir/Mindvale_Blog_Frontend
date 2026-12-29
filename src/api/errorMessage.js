const SERVER_PROBLEM = "The server has a problem. Please try again later.";
export const TOO_LARGE =
  "This is too large to send. Please shorten the article and try again.";

/**
 * What to tell the user about a failed request, for screens that show it
 * themselves (see `skipErrorToast` in ./axios.js)
 */
export function getErrorMessage(error, fallback = SERVER_PROBLEM) {
  if (error.request && !error.response) {
    return "Network error. Please check your connection.";
  }
  const status = error.response?.status;
  const data = error.response?.data;
  if (status === 413) return TOO_LARGE;
  // A 500 from the API has a plain message without details. Other server
  // errors, such as from a proxy, may not come from the API at all.
  if (status === 500) return data?.message || SERVER_PROBLEM;
  if (status > 500) return SERVER_PROBLEM;
  return data?.errors?.[0]?.message || data?.message || fallback;
}
