import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, onTestFinished, test, vi } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeListArticle, makeUser } from "./support/data";
import { apiError, apiUrl, server } from "./support/server";

const admin = makeUser("admin");
const author = makeUser("author");

/** Answers what the user list and user pages request */
const serveUsers = (...users) =>
  server.use(
    http.get(apiUrl("/users"), () => HttpResponse.json(users)),
    http.get(apiUrl("/users/:id"), ({ params }) =>
      HttpResponse.json(users.find((user) => user._id === params.id)),
    ),
    http.get(apiUrl("/articles/user/:id"), () =>
      HttpResponse.json(listResponse([])),
    ),
  );

/** Only the other account may be deleted, and only the own one is marked */
const expectOwnAccountInList = async () => {
  expect(
    await screen.findByRole("button", { name: `Delete ${author.name}` }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: `Delete ${admin.name}` }),
  ).not.toBeInTheDocument();
  expect(screen.getAllByText("You")).toHaveLength(1);
};

const expectOwnAccountPage = async () => {
  expect(await screen.findByText("You")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Delete User" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Change Role" }),
  ).not.toBeInTheDocument();
};

const openOwnPage = async (user) => {
  const ownLink = screen
    .getAllByRole("link", { name: "View" })
    .find((link) => link.getAttribute("href") === `/admin/users/${admin._id}`);
  await user.click(ownLink);
};

test("an admin recognises their own account after a reload", async () => {
  signInAs("admin");
  serveUsers(admin, author);
  const user = renderApp("/admin/users");

  await expectOwnAccountInList();
  await openOwnPage(user);
  await expectOwnAccountPage();
});

test("an admin recognises their own account after signing in", async () => {
  serveUsers(admin, author);
  server.use(
    http.post(apiUrl("/auth/login"), () =>
      HttpResponse.json({
        message: "Login successful",
        token: "admin-token",
        user: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
        },
      }),
    ),
  );
  const user = renderApp("/sign-in");
  await user.type(await screen.findByLabelText("Email"), admin.email);
  await user.type(screen.getByLabelText("Password"), "correct horse");
  await user.click(screen.getByRole("button", { name: "Sign In" }));

  await user.click(await screen.findByRole("button", { name: admin.name }));
  await user.click(
    await screen.findByRole("menuitem", { name: "Manage Users" }),
  );

  await expectOwnAccountInList();
  await openOwnPage(user);
  await expectOwnAccountPage();
});

test("an admin can delete another account and change its role", async () => {
  signInAs("admin");
  serveUsers(admin, author);
  renderApp(`/admin/users/${author._id}`);

  expect(
    await screen.findByRole("button", { name: "Delete User" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Change Role" }),
  ).toBeInTheDocument();
  expect(screen.queryByText("You")).not.toBeInTheDocument();
});

test.each([
  ["the list", "/admin/users", `Delete ${author.name}`],
  ["their page", `/admin/users/${author._id}`, "Delete User"],
])("shows a failed deletion of a user once, on %s", async (_, address, name) => {
  signInAs("admin");
  serveUsers(admin, author);
  const message =
    "Too many requests for this operation. Please try again later.";
  server.use(
    http.delete(apiUrl(`/users/${author._id}`), () => apiError(429, message)),
  );
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  const alert = vi.spyOn(window, "alert").mockReturnValue();
  onTestFinished(() => {
    confirm.mockRestore();
    alert.mockRestore();
  });
  const user = renderApp(address);

  await user.click(await screen.findByRole("button", { name }));

  expect(await screen.findByText(message)).toBeInTheDocument();
  expect(alert).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name })).toBeInTheDocument();
});

test("shows a failed role change once, in the dialog", async () => {
  signInAs("admin");
  serveUsers(admin, author);
  const message =
    "Too many requests for this operation. Please try again later.";
  server.use(
    http.put(apiUrl(`/users/${author._id}/role`), () => apiError(429, message)),
  );
  const user = renderApp(`/admin/users/${author._id}`);

  await user.click(await screen.findByRole("button", { name: "Change Role" }));
  await user.click(screen.getByRole("combobox"));
  await user.click(await screen.findByRole("option", { name: /^Admin/ }));
  await user.click(screen.getByRole("button", { name: "Update Role" }));

  expect(await screen.findByText(message)).toBeInTheDocument();
  expect(document.querySelector("[data-sonner-toast]")).toBeNull();
});

test("shows up to 100 articles of a user with their status", async () => {
  signInAs("admin");
  serveUsers(admin, author);
  const requests = [];
  server.use(
    http.get(apiUrl("/articles/user/:id"), ({ request, params }) => {
      requests.push([params.id, new URL(request.url).searchParams.get("limit")]);
      return HttpResponse.json(
        listResponse(
          [
            makeListArticle(),
            makeListArticle({
              _id: "507f1f77bcf86cd799439012",
              title: "Unfinished Thoughts",
              slug: "unfinished-thoughts",
              status: "draft",
              publishedAt: null,
            }),
          ],
          { limit: 100 },
        ),
      );
    }),
  );
  renderApp(`/admin/users/${author._id}`);

  expect(
    await screen.findByRole("link", { name: "Getting Started with Node.js" }),
  ).toHaveAttribute("href", "/articles/getting-started-with-nodejs");
  expect(
    screen.getByRole("link", { name: "Unfinished Thoughts" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Approved")).toBeInTheDocument();
  expect(screen.getByText("Draft")).toBeInTheDocument();
  expect(requests).toEqual([[author._id, "100"]]);
});

test("says when a user has no articles", async () => {
  signInAs("admin");
  serveUsers(admin, author);
  renderApp(`/admin/users/${author._id}`);

  expect(await screen.findByText("No articles found")).toBeInTheDocument();
  expect(screen.queryByText(/backend support/i)).not.toBeInTheDocument();
});

test("doesn't show articles that failed to load as no articles", async () => {
  signInAs("admin");
  serveUsers(admin, author);
  server.use(
    http.get(
      apiUrl("/articles/user/:id"),
      () => apiError(500, "Internal server error"),
      { once: true },
    ),
  );
  const user = renderApp(`/admin/users/${author._id}`);

  expect(
    await screen.findByText("The articles couldn't be loaded"),
  ).toBeInTheDocument();
  expect(screen.queryByText("No articles found")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Try Again" }));

  expect(await screen.findByText("No articles found")).toBeInTheDocument();
});

test("finds people by name or email, and by role", async () => {
  signInAs("admin");
  const reader = makeUser("user", {
    _id: "507f1f77bcf86cd799439004",
    name: "Ada Reader",
    email: "ada@example.com",
  });
  serveUsers(admin, author, reader);
  const user = renderApp("/admin/users");
  await screen.findByText("Ada Reader");

  await user.type(screen.getByRole("searchbox", { name: /search/i }), "ada@");

  expect(screen.getByText("Ada Reader")).toBeInTheDocument();
  expect(screen.queryByText(author.name)).not.toBeInTheDocument();

  await user.clear(screen.getByRole("searchbox", { name: /search/i }));
  await user.click(screen.getByRole("combobox", { name: "Role" }));
  await user.click(await screen.findByRole("option", { name: "Authors" }));

  expect(screen.getByText(author.name)).toBeInTheDocument();
  expect(screen.queryByText("Ada Reader")).not.toBeInTheDocument();
});
