import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeListArticle } from "./support/data";
import { apiUrl, server } from "./support/server";

// My Articles, where these tests start, lists no articles of its own, and
// nothing waits for review
beforeEach(() =>
  server.use(
    http.get(apiUrl("/articles/my/articles"), () =>
      HttpResponse.json(listResponse([])),
    ),
    http.get(apiUrl("/articles/admin/pending"), () =>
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

test("the dashboard says how many reviews wait, and opens the next one", async () => {
  signInAs("admin");
  const waiting = makeListArticle({
    status: "pending",
    reviewType: "new",
    title: "Notes from Ada",
  });
  server.use(
    http.get(apiUrl("/articles/admin/pending"), () =>
      HttpResponse.json(listResponse([waiting], { totalItems: 3 })),
    ),
  );

  renderApp("/admin");

  expect(await screen.findByText("3 waiting for review")).toBeInTheDocument();
  expect(screen.getByText("Next up: Notes from Ada")).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Open the queue" }),
  ).toHaveAttribute("href", `/admin/review-queue?article=${waiting._id}`);
});

test("the dashboard works when the queue can't be loaded", async () => {
  signInAs("admin");
  server.use(
    http.get(apiUrl("/articles/admin/pending"), () => HttpResponse.error()),
  );

  renderApp("/admin");

  expect(
    await screen.findByRole("heading", { level: 1, name: "Admin Dashboard" }),
  ).toBeInTheDocument();
  expect(screen.queryByText(/waiting for review/)).not.toBeInTheDocument();
});
