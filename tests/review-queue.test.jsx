import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeListArticle } from "./support/data";
import { apiUrl, server } from "./support/server";

const newArticle = makeListArticle({
  status: "pending",
  publishedAt: null,
  submittedAt: "2025-10-18T10:00:00.000Z",
  reviewType: "new",
  revision: "2025-10-18T10:00:00.000Z",
});

const changedArticle = makeListArticle({
  _id: "507f1f77bcf86cd799439014",
  title: "CSS Grid by Example",
  slug: "css-grid-by-example",
  reviewType: "changes",
  revision: "0b8f0c52-3f0e-4a53-9d0c-0c4d4b1f7a11",
  pendingChanges: {
    status: "pending",
    changes: {},
    submittedAt: "2025-10-20T12:00:00.000Z",
  },
});

/** Answers queue requests with what `respond` returns for their query */
const serveQueue = (respond) =>
  server.use(
    http.get(apiUrl("/articles/admin/pending"), ({ request }) =>
      respond(new URL(request.url).searchParams),
    ),
  );

const findItem = (title) => screen.findByRole("article", { name: title });

test("lists new articles and changes, with the total number waiting", async () => {
  signInAs("admin");
  serveQueue((query) =>
    HttpResponse.json(
      listResponse(query.get("limit") === "100" ? [newArticle, changedArticle] : [], {
        limit: 100,
        totalItems: 120,
      }),
    ),
  );

  renderApp("/admin/review-queue");

  const newItem = within(await findItem(newArticle.title));
  expect(newItem.getByText("New article")).toBeInTheDocument();
  const changedItem = within(await findItem(changedArticle.title));
  expect(changedItem.getByText("Change")).toBeInTheDocument();
  expect(screen.getByText(/120 waiting/)).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: /approve|reject/i }),
  ).not.toBeInTheDocument();
  expect(
    changedItem.queryByRole("link", { name: /review/i }),
  ).not.toBeInTheDocument();
});

test("reports a queue that fails to load, and tries again", async () => {
  signInAs("admin");
  let isDown = true;
  serveQueue(() =>
    isDown ? HttpResponse.error() : HttpResponse.json(listResponse([newArticle])),
  );
  const user = renderApp("/admin/review-queue");

  const retry = await screen.findByRole("button", { name: /try again/i });
  expect(screen.queryByText(/nothing to review/i)).not.toBeInTheDocument();
  isDown = false;
  await user.click(retry);

  expect(await findItem(newArticle.title)).toBeInTheDocument();
  await waitFor(() => expect(retry).not.toBeInTheDocument());
});
