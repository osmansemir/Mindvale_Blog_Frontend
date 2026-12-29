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
