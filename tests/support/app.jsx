import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import App from "@/App";
import ErrorBoundary from "@/components/ErrorBoundary";
import { AuthProvider } from "@/context/AuthContext";
import { makeUser } from "./data";
import { apiError, apiUrl, server } from "./server";

/** Opens the whole app at an address, and returns a user to act with */
export function renderApp(address = "/") {
  window.history.replaceState(null, "", address);
  render(
    <ErrorBoundary>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ErrorBoundary>,
  );
  return userEvent.setup();
}

/** Starts the test with a valid session. Call it before `renderApp()`. */
export function signInAs(role, overrides) {
  const account = makeUser(role, overrides);
  const token = `${role}-token`;
  localStorage.setItem("token", token);
  server.use(
    http.get(apiUrl("/auth/me"), ({ request }) =>
      request.headers.get("Authorization") === `Bearer ${token}`
        ? HttpResponse.json({ user: account })
        : apiError(401, "Not authorized"),
    ),
  );
  return account;
}
