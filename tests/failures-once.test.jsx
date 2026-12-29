import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeListArticle, makeUser } from "./support/data";
import { apiError, apiUrl, server } from "./support/server";

const MESSAGE = "Too many requests, try again in 15 minutes";
const author = makeUser("author");
const article = makeListArticle({ status: "pending", publishedAt: null });
const respondLimited = () => apiError(429, MESSAGE);

const LOADS = [
  {
    screen: "the user list",
    role: "admin",
    address: "/admin/users",
    failing: "/users",
  },
  {
    screen: "a user's page",
    role: "admin",
    address: `/admin/users/${author._id}`,
    failing: `/users/${author._id}`,
  },
  {
    screen: "a user's articles",
    role: "admin",
    address: `/admin/users/${author._id}`,
    failing: `/articles/user/${author._id}`,
  },
  {
    screen: "the review queue",
    role: "admin",
    address: "/admin/review-queue",
    failing: "/articles/admin/pending",
  },
  {
    screen: "an item of the review queue",
    role: "admin",
    address: `/admin/review-queue?article=${article._id}`,
    failing: `/articles/by-id/${article._id}`,
  },
  {
    screen: "the editor",
    role: "author",
    address: `/articles/edit/${article._id}`,
    failing: `/articles/by-id/${article._id}`,
  },
];

/** Serves what the screens load, except for the failing path */
const serveAllBut = (failing, respond) =>
  server.use(
    http.get(apiUrl(failing), respond),
    http.get(apiUrl(`/users/${author._id}`), () => HttpResponse.json(author)),
    http.get(apiUrl("/articles/admin/pending"), () =>
      HttpResponse.json(
        listResponse([
          { ...article, reviewType: "new", revision: article.updatedAt },
        ]),
      ),
    ),
  );

const queryToast = () => document.querySelector("[data-sonner-toast]");

test.each(LOADS)(
  "says once, on the page, why $screen couldn't be loaded",
  async ({ role, address, failing }) => {
    signInAs(role);
    serveAllBut(failing, respondLimited);

    renderApp(address);

    // Fails if a notification repeats the message
    expect(await screen.findByText(MESSAGE)).toBeInTheDocument();
    expect(queryToast()).toBeNull();
  },
);

test("still says that the session expired while a page loads", async () => {
  signInAs("admin");
  serveAllBut("/users", () => apiError(401, "Not authorized"));

  renderApp("/admin/users");

  expect(await screen.findByText(/session expired/i)).toBeInTheDocument();
  await waitFor(() => expect(localStorage.getItem("token")).toBeNull());
});

test("says once, in the dialog, why the upgrade to author failed", async () => {
  signInAs("user");
  server.use(
    http.put(apiUrl("/users/me/upgrade-to-author"), respondLimited),
  );
  const user = renderApp("/");
  await user.click(await screen.findByRole("button", { name: "Test user" }));
  await user.click(
    await screen.findByRole("button", { name: "Become an Author" }),
  );
  await user.click(
    await screen.findByRole("button", { name: "Become an Author" }),
  );

  expect(await screen.findByText(MESSAGE)).toBeInTheDocument();
  expect(queryToast()).toBeNull();
});
