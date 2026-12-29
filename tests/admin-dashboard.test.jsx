import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse } from "./support/data";
import { apiUrl, server } from "./support/server";

// My Articles, where these tests start, lists no articles of its own
beforeEach(() =>
  server.use(
    http.get(apiUrl("/articles/my/articles"), () =>
      HttpResponse.json(listResponse([])),
    ),
  ),
);

test("the Admin Dashboard breadcrumb opens a dashboard with the admin pages", async () => {
  signInAs("admin");
  const user = renderApp("/articles/my-articles");

  const breadcrumb = await screen.findByRole("navigation", {
    name: "Breadcrumb",
  });
  await user.click(
    await within(breadcrumb).findByRole("link", { name: "Admin Dashboard" }),
  );

  expect(
    await screen.findByRole("heading", { level: 1, name: "Admin Dashboard" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Review Queue/ })).toHaveAttribute(
    "href",
    "/admin/review-queue",
  );
  expect(screen.getByRole("link", { name: /Manage Users/ })).toHaveAttribute(
    "href",
    "/admin/users",
  );
  expect(screen.queryByText("404 - Not Found")).not.toBeInTheDocument();
});

test("the old dashboard address leads to the Admin Dashboard", async () => {
  signInAs("admin");
  renderApp("/admin/dashboard");

  expect(
    await screen.findByRole("heading", { level: 1, name: "Admin Dashboard" }),
  ).toBeInTheDocument();
});

test("authors get no Dashboard crumb, since only admins have one", async () => {
  signInAs("author");
  renderApp("/articles/my-articles");

  const breadcrumb = await screen.findByRole("navigation", {
    name: "Breadcrumb",
  });
  expect(within(breadcrumb).getByText("My Articles")).toBeInTheDocument();
  expect(within(breadcrumb).queryByText(/Dashboard/)).not.toBeInTheDocument();
});
