import { screen, waitFor, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeArticle, makeListArticle } from "./support/data";
import { apiError, apiUrl, server } from "./support/server";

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

test("shows not found for an article that doesn't exist", async () => {
  server.use(
    http.get(apiUrl("/articles/no-such-article"), () =>
      apiError(404, "Article not found"),
    ),
  );

  renderApp("/articles/no-such-article");

  expect(screen.queryByText("404 - Not Found")).not.toBeInTheDocument();
  expect(await screen.findByText("404 - Not Found")).toBeInTheDocument();
  // The page says it, so there is no message on top
  expect(screen.queryByText("Article not found")).not.toBeInTheDocument();
});

test.each([
  {
    failure: "a server error",
    respond: () => apiError(500, "Internal server error"),
    explanation: "The server has a problem. Please try again later.",
  },
  {
    failure: "a lost connection",
    respond: () => HttpResponse.error(),
    explanation: "The server can't be reached. Please check your connection.",
  },
  {
    failure: "too many requests",
    respond: () => apiError(429, "Too many requests, try again in 15 minutes"),
    explanation: "Too many requests, try again in 15 minutes",
  },
])(
  "explains $failure once, and loads the article on retry",
  async ({ respond, explanation }) => {
    serveArticle(makeArticle());
    server.use(
      http.get(apiUrl("/articles/getting-started-with-nodejs"), respond, {
        once: true,
      }),
    );

    const user = renderApp("/articles/getting-started-with-nodejs");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(explanation);
    expect(screen.queryByText("404 - Not Found")).not.toBeInTheDocument();
    // The HTTP client doesn't show a message as well
    expect(document.querySelector("[data-sonner-toast]")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByText("Node.js runs JavaScript on the server."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  },
);

/** Answers list requests for these tags only, as the API does for any of them */
const serveArticlesTagged = (tags, articles) =>
  server.use(
    http.get(apiUrl("/articles"), ({ request }) =>
      HttpResponse.json(
        listResponse(
          new URL(request.url).searchParams.get("tags") === tags
            ? articles
            : [],
        ),
      ),
    ),
  );

const listArticle = (id, title, tags) =>
  makeListArticle({
    _id: `507f1f77bcf86cd7994390${id}`,
    title,
    slug: title.toLowerCase().replaceAll(" ", "-"),
    tags,
  });

test("shows related articles, the ones with most shared tags first", async () => {
  serveArticle(makeArticle({ tags: ["nodejs", "javascript"] }));
  serveArticlesTagged("nodejs,javascript", [
    listArticle("21", "Closures", ["javascript"]),
    makeListArticle(),
    listArticle("22", "Streams", ["javascript", "nodejs"]),
    listArticle("23", "Clusters", ["nodejs", "servers"]),
  ]);

  renderApp("/articles/getting-started-with-nodejs");

  const heading = await screen.findByRole("heading", {
    name: "Related Articles",
  });
  expect(
    within(heading.parentElement)
      .getAllByRole("link")
      .map((link) => link.textContent),
  ).toEqual(["Streams", "Closures", "Clusters"]);
});
