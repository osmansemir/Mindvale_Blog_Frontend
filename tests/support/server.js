import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { listResponse } from "./data";

/** Full address of an API path, for request handlers */
export const apiUrl = (path) => `${import.meta.env.VITE_API_BASE_URL}${path}`;

/** An error as the API sends it */
export const apiError = (statusCode, message, errors) =>
  HttpResponse.json(
    { success: false, statusCode, message, ...(errors && { errors }) },
    { status: statusCode },
  );

const unknownRequests = [];

/** Returns the requests no handler knew since the last call */
export const takeUnknownRequests = () => unknownRequests.splice(0);

/**
 * The fake API. By default it only answers what the app requests on every
 * page, as an API without articles. Tests add the rest with `server.use()`.
 */
export const server = setupServer(
  http.get(apiUrl("/articles"), () => HttpResponse.json(listResponse([]))),
  http.get(apiUrl("/articles/slugs"), () => HttpResponse.json([])),
  http.get(apiUrl("/articles/tags"), () => HttpResponse.json([])),
  // Must stay last: the app catches failed requests, so they are recorded here
  http.all("*", ({ request }) => {
    unknownRequests.push(`${request.method} ${request.url}`);
    return HttpResponse.error();
  }),
);
