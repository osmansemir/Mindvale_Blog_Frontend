import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp } from "./support/app";
import { makeArticle } from "./support/data";
import { apiUrl, server } from "./support/server";

/** Serves these articles by slug */
const serveArticle = (...articles) =>
  server.use(
    ...articles.map((article) =>
      http.get(apiUrl(`/articles/${article.slug}`), () =>
        HttpResponse.json(article),
      ),
    ),
  );

test("opens an article directly, though it isn't in the loaded list", async () => {
  serveArticle(makeArticle());

  renderApp("/articles/getting-started-with-nodejs");

  expect(screen.getByText("Loading article...")).toBeInTheDocument();
  expect(
    await screen.findByText("Node.js runs JavaScript on the server."),
  ).toBeInTheDocument();
  expect(screen.queryByText("Loading article...")).not.toBeInTheDocument();
});
