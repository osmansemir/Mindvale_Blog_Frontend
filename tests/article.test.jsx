import { act, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse, passthrough } from "msw";
import { expect, test, vi } from "vitest";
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
  [
    "capital letters",
    "/articles/Getting-Started-With-Nodejs",
    "Getting-Started-With-Nodejs",
  ],
  ["a double hyphen", "/articles/getting--started", "getting--started"],
  ["a trailing hyphen", "/articles/getting-started-", "getting-started-"],
  ["a space", "/articles/getting%20started", "getting started"],
  ["a reserved word", "/articles/by-id", "by-id"],
])(
  "shows not found for an address with %s, without asking the API",
  async (_, path, slug) => {
    const asked = vi.fn();
    server.use(
      http.get(apiUrl("/articles/:slug"), ({ params }) => {
        if (params.slug === slug) asked();
        return passthrough();
      }),
    );

    renderApp(path);

    expect(await screen.findByText("404 - Not Found")).toBeInTheDocument();
    // Let any request the page would make go out
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(asked).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
  },
);

// The app loads these lists on every page, so only the page is checked
test.each(["slugs", "tags"])(
  "shows not found for /articles/%s, not the API's list as an article",
  async (list) => {
    renderApp(`/articles/${list}`);

    expect(await screen.findByText("404 - Not Found")).toBeInTheDocument();
    expect(screen.queryByText("Loading article...")).not.toBeInTheDocument();
    expect(screen.queryByText(/min read/)).not.toBeInTheDocument();
  },
);

test("shows not found when the API refuses the address as a slug", async () => {
  server.use(
    http.get(apiUrl("/articles/getting-started-with-nodejs"), () =>
      apiError(400, "Invalid request parameters"),
    ),
  );

  renderApp("/articles/getting-started-with-nodejs");

  expect(await screen.findByText("404 - Not Found")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Try again" }),
  ).not.toBeInTheDocument();
  expect(document.querySelector("[data-sonner-toast]")).toBeNull();
});

test("shows not found when the API answers with something other than an article", async () => {
  server.use(
    http.get(apiUrl("/articles/getting-started-with-nodejs"), () =>
      HttpResponse.json(["getting-started-with-nodejs"]),
    ),
  );

  renderApp("/articles/getting-started-with-nodejs");

  expect(await screen.findByText("404 - Not Found")).toBeInTheDocument();
  expect(screen.queryByText(/min read/)).not.toBeInTheDocument();
});

test.each([
  {
    failure: "a server error",
    respond: () =>
      apiError(
        500,
        "Something went wrong on our side. Please try again later.",
      ),
    // The API's message for a 500 is plain, so it is shown
    explanation: "Something went wrong on our side. Please try again later.",
  },
  {
    failure: "a server error from a proxy",
    respond: () =>
      new HttpResponse("<html>Bad gateway</html>", { status: 502 }),
    explanation: "The server has a problem. Please try again later.",
  },
  {
    failure: "a lost connection",
    respond: () => HttpResponse.error(),
    explanation: "Network error. Please check your connection.",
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

test.each([
  ["the API reports a problem", () => apiError(500, "Internal server error")],
  ["the connection is lost", () => HttpResponse.error()],
])("leaves out related articles when %s", async (_, respond) => {
  const requested = vi.fn(respond);
  serveArticle(makeArticle());
  server.use(
    http.get(apiUrl("/articles"), ({ request }) =>
      new URL(request.url).searchParams.has("tags")
        ? requested()
        : HttpResponse.json(listResponse([])),
    ),
  );

  renderApp("/articles/getting-started-with-nodejs");

  await waitFor(() => expect(requested).toHaveBeenCalled());
  // Let the app handle the failure
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(
    screen.getByText("Node.js runs JavaScript on the server."),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("heading", { name: "Related Articles" }),
  ).not.toBeInTheDocument();
  expect(document.querySelector("[data-sonner-toast]")).toBeNull();
});

test("keeps the open article when the one before it answers late", async () => {
  const streams = listArticle("22", "Streams", ["nodejs"]);
  serveArticle(makeArticle({ tags: ["nodejs"] }));
  serveArticlesTagged("nodejs", [streams]);
  let answerStreams;
  const streamsAnswer = new Promise((resolve) => (answerStreams = resolve));
  const streamsSent = vi.fn();
  server.use(
    http.get(apiUrl("/articles/streams"), async () => {
      await streamsAnswer;
      streamsSent();
      return HttpResponse.json({ ...streams, markdown: "Data in pieces." });
    }),
  );
  const user = renderApp("/articles/getting-started-with-nodejs");

  await user.click(await screen.findByRole("link", { name: "Streams" }));
  expect(await screen.findByText("Loading article...")).toBeInTheDocument();
  expect(
    screen.queryByText("Node.js runs JavaScript on the server."),
  ).not.toBeInTheDocument();
  act(() => window.history.back());
  await screen.findByText("Node.js runs JavaScript on the server.");
  answerStreams();
  await waitFor(() => expect(streamsSent).toHaveBeenCalled());
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

  expect(
    screen.getByText("Node.js runs JavaScript on the server."),
  ).toBeInTheDocument();
  expect(screen.queryByText("Data in pieces.")).not.toBeInTheDocument();
});

test.each(["author", "admin"])(
  "lets an %s preview an unpublished article",
  async (role) => {
    signInAs(role);
    server.use(
      http.get(apiUrl("/articles/unfinished-thoughts"), ({ request }) =>
        request.headers.get("Authorization") === `Bearer ${role}-token`
          ? HttpResponse.json(
              makeArticle({
                slug: "unfinished-thoughts",
                markdown: "Not done yet.",
                status: "draft",
                publishedAt: null,
              }),
            )
          : apiError(404, "Article not found"),
      ),
    );

    renderApp("/articles/unfinished-thoughts");

    expect(await screen.findByText("Not done yet.")).toBeInTheDocument();
    expect(screen.getByText("Not published")).toBeInTheDocument();
    expect(screen.queryByText(/October 18, 2025/)).not.toBeInTheDocument();
  },
);

test.each(["user", "admin"])(
  "shows an article of a former author to an %s",
  async (role) => {
    signInAs(role);
    serveArticle(makeArticle({ author: { name: "Former author" } }));

    renderApp("/articles/getting-started-with-nodejs");

    const name = await screen.findByRole("heading", { name: "Former author" });
    // Nothing but the name: no empty role badge, no email, no link
    expect(name.parentElement).toHaveTextContent(/^Former author$/);
    expect(name.parentElement.children).toHaveLength(1);
    expect(
      screen.queryByRole("link", { name: /former author/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Node.js runs JavaScript on the server."),
    ).toBeInTheDocument();
  },
);

test("shows when an article was published and how long it takes to read", async () => {
  serveArticle(
    makeArticle({
      createdAt: "2025-03-04T12:00:00.000Z",
      publishedAt: "2025-10-19T12:00:00.000Z",
      updatedAt: "2025-10-19T12:00:00.000Z",
      readingMinutes: 7,
    }),
  );

  renderApp("/articles/getting-started-with-nodejs");

  expect(await screen.findByText("Published:")).toBeInTheDocument();
  expect(screen.getByText("Published:").parentElement).toHaveTextContent(
    "Published: October 19, 2025",
  );
  expect(screen.getByText("7 min read")).toBeInTheDocument();
  expect(screen.queryByText(/March 4, 2025/)).not.toBeInTheDocument();
});

test("shows the publish date and reading time of related articles", async () => {
  serveArticle(makeArticle({ tags: ["nodejs"], readingMinutes: 7 }));
  serveArticlesTagged("nodejs", [
    {
      ...listArticle("22", "Streams", ["nodejs"]),
      publishedAt: "2025-11-20T12:00:00.000Z",
      readingMinutes: 12,
    },
  ]);

  renderApp("/articles/getting-started-with-nodejs");

  expect(await screen.findByText("Nov 20, 2025")).toBeInTheDocument();
  expect(screen.getByText("12 min read")).toBeInTheDocument();
});

test("marks the article text with its language", async () => {
  serveArticle(makeArticle({ language: "de", markdown: "Guten Tag." }));

  renderApp("/articles/getting-started-with-nodejs");

  expect(
    (await screen.findByText("Guten Tag.")).closest("[lang]"),
  ).toHaveAttribute("lang", "de");
});

test.each([
  {
    given: "with a name",
    reviewedBy: { _id: "507f1f77bcf86cd799439003", name: "Rita Reviewer" },
    ending: "by Rita Reviewer",
  },
  {
    given: "as an ID only",
    reviewedBy: "507f1f77bcf86cd799439003",
    ending: "[AP]M",
  },
])(
  "shows an admin the review with a reviewer sent $given",
  async ({ reviewedBy, ending }) => {
    signInAs("admin");
    serveArticle(
      makeArticle({ reviewedAt: "2025-10-19T12:00:00.000Z", reviewedBy }),
    );

    renderApp("/articles/getting-started-with-nodejs");

    const label = await screen.findByText("Approved:");
    expect(label.parentElement.textContent).toMatch(new RegExp(`${ending}$`));
  },
);

test("shows the title above the text, in the breadcrumb and in the tab", async () => {
  serveArticle(
    makeArticle({
      markdown: "# Getting Started with Node.js\n\nNode.js runs JavaScript.",
    }),
  );

  renderApp("/articles/getting-started-with-nodejs");

  expect(
    await screen.findByRole("heading", {
      level: 1,
      name: "Getting Started with Node.js",
    }),
  ).toBeInTheDocument();
  expect(
    screen.getByText("A comprehensive guide to Node.js"),
  ).toBeInTheDocument();
  // A first heading that repeats the title isn't shown twice
  expect(
    screen.getAllByRole("heading", { name: "Getting Started with Node.js" }),
  ).toHaveLength(1);
  expect(
    await within(
      screen.getByRole("navigation", { name: "Breadcrumb" }),
    ).findByText("Getting Started with Node.js"),
  ).toBeInTheDocument();
  expect(document.title).toBe("Getting Started with Node.js · Mindvale");
});
