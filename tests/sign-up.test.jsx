import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp } from "./support/app";
import { apiError, apiUrl, server } from "./support/server";

/** Records the bodies of sign-up requests, and accepts them all */
const acceptSignUps = () => {
  const bodies = [];
  server.use(
    http.post(apiUrl("/auth/register"), async ({ request }) => {
      bodies.push(await request.json());
      return HttpResponse.json(
        { message: "User registered successfully" },
        { status: 201 },
      );
    }),
  );
  return bodies;
};

const signUp = async (user, password) => {
  await user.type(screen.getByLabelText("Full Name"), "Ada Lovelace");
  await user.type(screen.getByLabelText("Email"), "ada@example.com");
  await user.type(screen.getByLabelText("Password"), password);
  await user.type(screen.getByLabelText("Confirm Password"), password);
  await user.click(screen.getByRole("button", { name: "Create Account" }));
};

test.each([
  ["7 characters", "Abcde1!", "Password must be at least 8 characters"],
  ["73 bytes", "x".repeat(73), "Password must not exceed 72 bytes"],
  [
    "37 characters of 74 bytes",
    "é".repeat(37),
    "Password must not exceed 72 bytes",
  ],
  ["only spaces", " ".repeat(8), "Password must not be made only of spaces"],
])("refuses a password of %s", async (_, password, message) => {
  const requests = acceptSignUps();
  const user = renderApp("/sign-up");
  await screen.findByLabelText("Password");

  await signUp(user, password);

  expect(await screen.findByText(message)).toBeInTheDocument();
  expect(requests).toEqual([]);
});

test.each([
  ["8 characters", "abcdefgh"],
  ["72 bytes", "é".repeat(36)],
  ["spaces around it", "  secret  "],
])("signs up with an unchanged password of %s", async (_, password) => {
  const requests = acceptSignUps();
  const user = renderApp("/sign-up");
  await screen.findByLabelText("Password");

  await signUp(user, password);

  await waitFor(() => expect(requests).toHaveLength(1));
  expect(requests[0].password).toBe(password);
});

test("tells the password rules, and the strength from 8 characters", async () => {
  const user = renderApp("/sign-up");
  const password = await screen.findByLabelText("Password");
  expect(password).toHaveAccessibleDescription(/at least 8 characters/i);

  await user.type(password, "Abcde1!");
  expect(screen.queryByText(/password strength/i)).not.toBeInTheDocument();

  await user.type(password, "x");
  expect(screen.getByText(/password strength/i)).toBeInTheDocument();
});

test("shows the API's message after too many requests", async () => {
  const message =
    "Too many authentication attempts. Please try again after 15 minutes.";
  server.use(
    http.post(apiUrl("/auth/register"), () => apiError(429, message)),
  );
  const user = renderApp("/sign-up");
  await screen.findByLabelText("Password");

  await signUp(user, "abcdefgh");

  const notifications = await screen.findByRole("region", {
    name: /notifications/i,
  });
  expect(await within(notifications).findByText(message)).toBeInTheDocument();
});
