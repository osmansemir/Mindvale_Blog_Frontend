import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeListArticle } from "./support/data";
import { apiUrl, server } from "./support/server";

test("my articles show when they were created, and no reviewer without a name", async () => {
  const { _id, name, role } = signInAs("author");
  server.use(
    http.get(apiUrl("/articles/my/articles"), () =>
      HttpResponse.json(
        listResponse([
          makeListArticle({
            author: { _id, name, role },
            createdAt: "2025-03-04T12:00:00.000Z",
            reviewedAt: "2025-10-19T12:00:00.000Z",
            reviewedBy: "507f1f77bcf86cd799439003",
          }),
        ]),
      ),
    ),
  );

  renderApp("/articles/my-articles");

  expect(await screen.findByText(/^Created:/)).toHaveTextContent(
    `Created: ${new Date(2025, 2, 4).toLocaleDateString()}`,
  );
  expect(screen.getByText(/^Reviewed:/)).toHaveTextContent(
    `Reviewed: ${new Date(2025, 9, 19).toLocaleDateString()}`,
  );
  expect(screen.queryByText(/undefined/)).not.toBeInTheDocument();
});
