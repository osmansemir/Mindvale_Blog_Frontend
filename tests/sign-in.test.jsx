import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp } from "./support/app";
import { apiError, apiUrl, server } from "./support/server";

const signIn = async (user) => {
  await user.type(await screen.findByLabelText("Email"), "ada@example.com");
  await user.type(screen.getByLabelText("Password"), "wrong password");
  await user.click(screen.getByRole("button", { name: "Sign In" }));
};

test("shows once that the password is wrong", async () => {
  server.use(
    http.post(apiUrl("/auth/login"), () =>
      apiError(400, "Invalid email or password"),
    ),
  );
  const user = renderApp("/sign-in");

  await signIn(user);

  // Fails if a notification repeats the message in the form
  expect(
    await screen.findByText("Invalid email or password"),
  ).toBeInTheDocument();
  expect(document.querySelector("[data-sonner-toast]")).toBeNull();
});

test("doesn't blame the password for a connection problem", async () => {
  server.use(http.post(apiUrl("/auth/login"), () => HttpResponse.error()));
  const user = renderApp("/sign-in");

  await signIn(user);

  expect(await screen.findByText(/network error/i)).toBeInTheDocument();
  expect(screen.queryByText(/check your credentials/i)).not.toBeInTheDocument();
});
