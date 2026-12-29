import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeArticle } from "./support/data";
import { apiError, apiUrl, server } from "./support/server";

// The slug doesn't follow from the title, as after an edit through the API
const live = makeArticle({ title: "CSS Grid", slug: "learn-css-grid" });
const editAddress = `/articles/edit/${live._id}`;

/** Changes of an author that wait for review, as the API returns them */
const waiting = (changes) => ({
  changes,
  revision: "5e0c6d0e-6f0b-4c53-9d1c-0a8f3c1b2a11",
  submittedAt: "2025-10-20T09:00:00.000Z",
  status: "pending",
});

const titleField = () => screen.findByPlaceholderText("Title");
const textField = () => screen.getByPlaceholderText(/type your markdown/i);
const save = (user) => user.click(screen.getByRole("button", { name: "Save" }));

/** Serves an article, and answers saving with `respond`. Returns what was sent. */
function serveArticle(article, respond) {
  const { markdown: _markdown, ...listArticle } = article;
  const saved = [];
  server.use(
    http.get(apiUrl(`/articles/by-id/${article._id}`), () =>
      HttpResponse.json(article),
    ),
    http.get(apiUrl("/articles/my/articles"), () =>
      HttpResponse.json(listResponse([listArticle])),
    ),
    http.put(apiUrl(`/articles/${article._id}`), async ({ request }) => {
      const body = await request.json();
      saved.push(body);
      return respond(body);
    }),
  );
  return saved;
}

test("offers to view and to edit a published article", async () => {
  serveArticle(live);
  signInAs("author");
  const user = renderApp("/articles/my-articles");

  expect(await screen.findByRole("link", { name: "View" })).toHaveAttribute(
    "href",
    "/articles/learn-css-grid",
  );
  await user.click(screen.getByRole("link", { name: "Edit" }));

  expect(await titleField()).toHaveValue("CSS Grid");
});

test("continues from the waiting changes", async () => {
  serveArticle({
    ...live,
    pendingChanges: waiting({ title: "CSS Grid in Depth" }),
  });
  signInAs("author");
  renderApp(editAddress);

  expect(await titleField()).toHaveValue("CSS Grid in Depth");
  expect(textField()).toHaveValue(live.markdown);
});

test("doesn't open the editor without the waiting changes when the session expired", async () => {
  const article = {
    ...live,
    pendingChanges: waiting({ title: "CSS Grid in Depth" }),
  };
  serveArticle(article);
  signInAs("author");
  const user = renderApp("/articles/my-articles");
  const editLink = await screen.findByRole("link", { name: "Edit" });
  // The API answers an expired session like a visitor, not with a 401
  server.use(
    http.get(apiUrl(`/articles/by-id/${live._id}`), () =>
      HttpResponse.json(live),
    ),
    http.get(apiUrl("/auth/me"), () => apiError(401, "Token expired")),
  );

  await user.click(editLink);

  expect(await screen.findByText(/session expired/i)).toBeInTheDocument();
  expect(screen.queryByPlaceholderText("Title")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
});

const draft = { ...live, status: "draft", publishedAt: null };

/** The API's answers to saving, see the table in its docs/frontend-guide.md */
const saveDirectly = (article) => (body) =>
  HttpResponse.json({ ...article, ...body });
const queue = (body) =>
  HttpResponse.json(
    { ...live, pendingChanges: waiting({ title: body.title }) },
    { status: 202 },
  );
const nothingDiffers = () => HttpResponse.json(live);

test.each([
  ["an unpublished article", "author", draft, saveDirectly(draft), /^saved$/i],
  [
    "an edit equal to the live version",
    "author",
    live,
    nothingDiffers,
    /nothing is waiting for review/i,
  ],
  ["an admin's edit", "admin", live, saveDirectly(live), /published/i],
  [
    "an author's edit",
    "author",
    live,
    queue,
    /waiting for review.*original stays online/i,
  ],
])("tells what happened to %s", async (_case, role, article, respond, text) => {
  serveArticle(article, respond);
  signInAs(role);
  const user = renderApp(editAddress);
  await titleField();

  await save(user);

  expect(
    await screen.findByRole("heading", { name: "My Articles" }),
  ).toBeInTheDocument();
  const messages = document.querySelectorAll("[data-sonner-toast]");
  expect(messages).toHaveLength(1);
  expect(messages[0]).toHaveTextContent(text);
});

test("keeps the text and shows the API's message when the article changed meanwhile", async () => {
  const message =
    "This article changed while you were editing it. Load it again and retry.";
  serveArticle(live, () => apiError(409, message));
  signInAs("author");
  const user = renderApp(editAddress);
  await titleField();
  await user.type(textField(), " More.");

  await save(user);

  expect(await screen.findAllByText(message)).toHaveLength(1);
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled(),
  );
  expect(textField()).toHaveValue(`${live.markdown} More.`);
  expect(textField()).toBeEnabled();
});

test("shows a waiting edit nowhere as published", async () => {
  serveArticle(live, queue);
  server.use(
    http.get(apiUrl("/articles"), () => HttpResponse.json(listResponse([live]))),
  );
  signInAs("author");
  const user = renderApp(editAddress);
  await user.clear(await titleField());
  await user.type(await titleField(), "Subgrid");

  await save(user);

  expect(await screen.findByText("CSS Grid")).toBeInTheDocument();
  expect(screen.queryByText("Subgrid")).not.toBeInTheDocument();
  await user.click(screen.getAllByRole("link", { name: /home/i })[0]);
  expect(
    await screen.findByRole("link", { name: "CSS Grid" }),
  ).toHaveAttribute("href", "/articles/learn-css-grid");
  expect(screen.queryByText("Subgrid")).not.toBeInTheDocument();
});

test("keeps the known slugs as they were while an edit waits", async () => {
  serveArticle(live, queue);
  const created = [];
  server.use(
    http.get(apiUrl("/articles/slugs"), () =>
      HttpResponse.json([{ _id: live._id, slug: live.slug }]),
    ),
    http.get(apiUrl("/articles/tags"), () => HttpResponse.json(["css"])),
    http.post(apiUrl("/articles"), async ({ request }) => {
      created.push((await request.json()).slug);
      return HttpResponse.json(draft, { status: 201 });
    }),
  );
  signInAs("author");
  const user = renderApp(editAddress);
  await user.clear(await titleField());
  await user.type(await titleField(), "Subgrid");
  await save(user);

  await user.click(await screen.findByRole("link", { name: "New Article" }));
  await user.type(await titleField(), "Learn CSS Grid");
  await user.type(
    screen.getByPlaceholderText("Description"),
    "Layouts without a framework",
  );
  await user.type(textField(), "Grid places items in rows and columns.");
  await user.click(screen.getByPlaceholderText("#Tags"));
  await user.click(await screen.findByRole("option", { name: "css" }));
  await save(user);
  expect(await screen.findByText(/slug already exists/i)).toBeInTheDocument();

  await user.clear(await titleField());
  await user.type(await titleField(), "Subgrid");
  await save(user);
  await waitFor(() => expect(created).toEqual(["subgrid"]));
});

const waitingRename = waiting({
  title: "CSS Grid in Depth",
  slug: "grid-in-depth",
});

test.each([
  ["the waiting slug with the waiting title", null, "grid-in-depth"],
  ["the live slug with the live title", "CSS Grid", "learn-css-grid"],
  ["a new slug with a new title", "Subgrid", "subgrid"],
])("saves %s", async (_case, newTitle, slug) => {
  const saved = serveArticle({ ...live, pendingChanges: waitingRename }, queue);
  server.use(
    http.get(apiUrl("/articles/slugs"), () =>
      HttpResponse.json([{ _id: live._id, slug: live.slug }]),
    ),
  );
  signInAs("author");
  const user = renderApp(editAddress);
  await titleField();
  if (newTitle) {
    await user.clear(await titleField());
    await user.type(await titleField(), newTitle);
  }

  await save(user);

  await waitFor(() => expect(saved).toHaveLength(1));
  expect(saved[0].slug).toBe(slug);
});

test("asks for another title when the waiting slug was taken meanwhile", async () => {
  const saved = serveArticle({ ...live, pendingChanges: waitingRename }, queue);
  server.use(
    http.get(apiUrl("/articles/slugs"), () =>
      HttpResponse.json([{ slug: live.slug }, { slug: "grid-in-depth" }]),
    ),
  );
  signInAs("author");
  const user = renderApp(editAddress);
  await titleField();

  await save(user);

  expect(await screen.findByText(/slug already exists/i)).toBeInTheDocument();
  expect(saved).toEqual([]);
});
