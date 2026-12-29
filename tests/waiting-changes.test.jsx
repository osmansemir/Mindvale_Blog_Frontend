import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeArticle } from "./support/data";
import { apiError, apiUrl, server } from "./support/server";

const live = makeArticle({ title: "CSS Grid", slug: "learn-css-grid" });

const waiting = {
  changes: { title: "CSS Grid in Depth", slug: "css-grid-in-depth" },
  revision: "5e0c6d0e-6f0b-4c53-9d1c-0a8f3c1b2a11",
  submittedAt: "2025-10-20T09:00:00.000Z",
  status: "pending",
};
const rejected = {
  ...waiting,
  status: "rejected",
  rejectionReason: "Please explain the new title in the text",
  reviewedAt: "2025-10-21T09:00:00.000Z",
  reviewedBy: { _id: "507f1f77bcf86cd799439003", name: "Test admin" },
};

/** Serves my articles with one article, which the returned function replaces */
function serveMyArticle(article) {
  let current = article;
  server.use(
    http.get(apiUrl("/articles/my/articles"), ({ request }) => {
      // Lists don't have the full text
      const { markdown: _markdown, ...listArticle } = current;
      const limit = new URL(request.url).searchParams.get("limit");
      return HttpResponse.json(
        listResponse(limit === "100" ? [listArticle] : [], { limit: 100 }),
      );
    }),
  );
  return (replacement) => {
    current = replacement;
  };
}

function openMyArticles() {
  signInAs("author");
  return renderApp("/articles/my-articles");
}

test("shows waiting changes next to the article's own status", async () => {
  serveMyArticle({ ...live, pendingChanges: waiting });
  openMyArticles();

  expect(await screen.findByText("CSS Grid")).toBeInTheDocument();
  expect(screen.getByText("Approved", { selector: "div" })).toBeInTheDocument();
  expect(screen.getByText("Changes waiting for review")).toBeInTheDocument();
});

test("shows rejected changes with the reason", async () => {
  serveMyArticle({ ...live, pendingChanges: rejected });
  openMyArticles();

  expect(await screen.findByText("Changes rejected")).toBeInTheDocument();
  expect(screen.getByText("Approved", { selector: "div" })).toBeInTheDocument();
  expect(screen.getByText(rejected.rejectionReason)).toBeInTheDocument();
  expect(
    screen.queryByText("Changes waiting for review"),
  ).not.toBeInTheDocument();
});
