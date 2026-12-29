import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeUser } from "./support/data";
import { apiUrl, server } from "./support/server";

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
