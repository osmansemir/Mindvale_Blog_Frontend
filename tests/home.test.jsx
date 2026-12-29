import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeListArticle } from "./support/data";
import { apiUrl, server } from "./support/server";

test("shows the title and description of each article", async () => {
  server.use(
    http.get(apiUrl("/articles"), () =>
      HttpResponse.json(
        listResponse([
          makeListArticle(),
          makeListArticle({
            _id: "507f1f77bcf86cd799439012",
            title: "CSS Grid by Example",
            slug: "css-grid-by-example",
            description: "Layouts without a framework",
            author: { name: "Former author" },
          }),
        ]),
      ),
    ),
  );

  renderApp("/");

  expect(
    await screen.findByRole("link", { name: "Getting Started with Node.js" }),
  ).toHaveAttribute("href", "/articles/getting-started-with-nodejs");
  expect(
    screen.getByText("A comprehensive guide to Node.js"),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "CSS Grid by Example" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Layouts without a framework")).toBeInTheDocument();
});

/** Answers list requests with what `respond` returns for their query */
const serveArticles = (respond) =>
  server.use(
    http.get(apiUrl("/articles"), ({ request }) =>
      HttpResponse.json(respond(new URL(request.url).searchParams)),
    ),
  );

const nodeArticle = makeListArticle({ featured: true });
const cssArticle = makeListArticle({
  _id: "507f1f77bcf86cd799439012",
  title: "CSS Grid by Example",
  slug: "css-grid-by-example",
  description: "Layouts without a framework",
  tags: ["css"],
});

/** Waits until the list shows exactly these articles, in this order */
const expectArticles = (...articles) =>
  waitFor(() =>
    expect(
      screen
        .queryAllByRole("article")
        .map((poster) => within(poster).getByRole("link").getAttribute("href")),
    ).toEqual(articles.map((article) => `/articles/${article.slug}`)),
  );

test("searches the articles", async () => {
  serveArticles((query) =>
    listResponse(
      query.get("search") === "grid" ? [cssArticle] : [nodeArticle, cssArticle],
    ),
  );
  const user = renderApp("/");
  await expectArticles(nodeArticle, cssArticle);

  await user.type(screen.getByPlaceholderText(/search articles/i), "grid");

  await expectArticles(cssArticle);
  expect(screen.getByText("Found 1 result")).toBeInTheDocument();
});

test("keeps the newest results when an older search answers late", async () => {
  let answerOldSearch;
  const oldSearchAnswered = new Promise((resolve) => {
    answerOldSearch = resolve;
  });
  const searches = [];
  server.use(
    http.get(apiUrl("/articles"), async ({ request }) => {
      const search = new URL(request.url).searchParams.get("search");
      searches.push(search);
      if (search === "node") await oldSearchAnswered;
      return HttpResponse.json(
        listResponse(search === "grid" ? [cssArticle] : [nodeArticle]),
      );
    }),
  );
  const user = renderApp("/");
  await expectArticles(nodeArticle);
  const searchField = screen.getByPlaceholderText(/search articles/i);
  await user.type(searchField, "node");
  await waitFor(() => expect(searches).toContain("node"));
  await user.clear(searchField);
  await user.type(searchField, "grid");
  await expectArticles(cssArticle);

  answerOldSearch();
  await new Promise((resolve) => setTimeout(resolve, 50));

  await expectArticles(cssArticle);
});

test("filters the articles by tag", async () => {
  server.use(
    http.get(apiUrl("/articles/tags"), () =>
      HttpResponse.json(["nodejs", "css"]),
    ),
  );
  serveArticles((query) =>
    listResponse(
      query.get("tags") === "css" ? [cssArticle] : [nodeArticle, cssArticle],
    ),
  );
  const user = renderApp("/");
  await expectArticles(nodeArticle, cssArticle);

  await user.click(await screen.findByRole("button", { name: /all tags/i }));
  await user.click(await screen.findByRole("button", { name: "css" }));
  await user.click(screen.getByRole("button", { name: "Done" }));

  await expectArticles(cssArticle);
});

test("shows only featured articles", async () => {
  serveArticles((query) =>
    listResponse(
      query.get("featured") === "true"
        ? [nodeArticle]
        : [nodeArticle, cssArticle],
    ),
  );
  const user = renderApp("/");
  await expectArticles(nodeArticle, cssArticle);

  await user.click(screen.getByRole("button", { name: /filters/i }));
  await user.click(
    await screen.findByRole("checkbox", { name: /only featured/i }),
  );

  await expectArticles(nodeArticle);
});

test("lets an admin filter by status", async () => {
  signInAs("admin");
  const draft = makeListArticle({
    title: "Unfinished Thoughts",
    slug: "unfinished-thoughts",
    status: "draft",
    publishedAt: null,
  });
  serveArticles((query) =>
    listResponse(query.get("status") === "draft" ? [draft] : [cssArticle]),
  );
  const user = renderApp("/");
  await expectArticles(cssArticle);

  await user.click(screen.getByRole("button", { name: /filters/i }));
  await user.click(await screen.findByRole("combobox", { name: "Status" }));
  await user.click(await screen.findByRole("option", { name: "Draft" }));

  await expectArticles(draft);
});

test("sorts the articles by title", async () => {
  serveArticles((query) =>
    listResponse(
      query.get("sortBy") === "title" && query.get("order") === "asc"
        ? [cssArticle, nodeArticle]
        : [nodeArticle, cssArticle],
    ),
  );
  const user = renderApp("/");
  await expectArticles(nodeArticle, cssArticle);

  await user.click(screen.getByRole("combobox"));
  await user.click(await screen.findByRole("option", { name: "Title A-Z" }));

  await expectArticles(cssArticle, nodeArticle);
});

test("moves through the pages", async () => {
  serveArticles((query) => {
    const page = Number(query.get("page"));
    return listResponse([page === 2 ? cssArticle : nodeArticle], {
      page,
      totalItems: 11,
    });
  });
  const user = renderApp("/");
  await expectArticles(nodeArticle);

  await user.click(screen.getByRole("button", { name: "Next" }));

  await expectArticles(cssArticle);
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
});

test("goes back to the first page when the filters change", async () => {
  serveArticles((query) => {
    const page = Number(query.get("page"));
    if (query.get("search") === "grid") {
      return listResponse(page === 1 ? [cssArticle] : [], {
        page,
        totalItems: 1,
      });
    }
    return listResponse([nodeArticle], { page, totalItems: 11 });
  });
  const user = renderApp("/");
  await expectArticles(nodeArticle);
  await user.click(screen.getByRole("button", { name: "Next" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled(),
  );

  await user.type(screen.getByPlaceholderText(/search articles/i), "grid");

  await expectArticles(cssArticle);
});

/** Answers list requests sorted by a date, as the API does */
const serveSorted = (articles) =>
  serveArticles((query) => {
    const field = query.get("sortBy");
    const direction = query.get("order") === "asc" ? 1 : -1;
    return listResponse(
      articles.toSorted((a, b) => direction * a[field].localeCompare(b[field])),
    );
  });

// Started first, but published last
const longDraftedArticle = makeListArticle({
  title: "Worth the Wait",
  slug: "worth-the-wait",
  createdAt: "2025-01-05T10:00:00.000Z",
  publishedAt: "2025-11-20T12:00:00.000Z",
});
const quickArticle = {
  ...cssArticle,
  createdAt: "2025-06-01T10:00:00.000Z",
  publishedAt: "2025-06-02T12:00:00.000Z",
};

test("sorts by publish date, newest first unless the reader changes it", async () => {
  serveSorted([quickArticle, longDraftedArticle]);
  const user = renderApp("/");
  await expectArticles(longDraftedArticle, quickArticle);
  expect(screen.getByRole("combobox")).toHaveTextContent("Newest First");

  await user.click(screen.getByRole("combobox"));
  await user.click(await screen.findByRole("option", { name: "Oldest First" }));

  await expectArticles(quickArticle, longDraftedArticle);
});

test.each([
  { status: "Draft", sortBy: "createdAt" },
  { status: "Pending Review", sortBy: "createdAt" },
  { status: "Rejected", sortBy: "createdAt" },
  { status: "Approved", sortBy: "publishedAt" },
])(
  "sorts by $sortBy when an admin filters by $status",
  async ({ status, sortBy }) => {
    signInAs("admin");
    serveArticles((query) =>
      listResponse(
        query.has("status") &&
          query.get("sortBy") === sortBy &&
          query.get("order") === "desc"
          ? [cssArticle]
          : [nodeArticle],
      ),
    );
    const user = renderApp("/");
    await expectArticles(nodeArticle);

    await user.click(screen.getByRole("button", { name: /filters/i }));
    await user.click(await screen.findByRole("combobox", { name: "Status" }));
    await user.click(await screen.findByRole("option", { name: status }));

    await expectArticles(cssArticle);
  },
);

test("shows when each article was published and how long it takes to read", async () => {
  signInAs("admin");
  serveArticles(() =>
    listResponse([
      { ...longDraftedArticle, readingMinutes: 12 },
      { ...quickArticle, readingMinutes: 1, publishedAt: null },
    ]),
  );

  renderApp("/");

  expect(await screen.findByText("Nov 20, 2025")).toBeInTheDocument();
  expect(screen.getByText("12 min read")).toBeInTheDocument();
  expect(screen.getByText("Not published")).toBeInTheDocument();
  expect(screen.getByText("1 min read")).toBeInTheDocument();
  // The dates their drafts were started
  expect(screen.queryByText(/Jan 5, 2025|Jun 1, 2025/)).not.toBeInTheDocument();
});

test("filters by an author, sending their id", async () => {
  const otherAuthor = { _id: "507f1f77bcf86cd799439009", name: "Ada Writer" };
  const adaArticle = makeListArticle({
    _id: "507f1f77bcf86cd799439013",
    title: "Notes from Ada",
    slug: "notes-from-ada",
    author: { ...otherAuthor, role: "author" },
  });
  const authorQueries = [];
  serveArticles((query) => {
    if (query.has("author")) authorQueries.push(query.get("author"));
    if (query.get("author") === otherAuthor._id) {
      return listResponse([adaArticle]);
    }
    return listResponse([nodeArticle, adaArticle]);
  });
  const user = renderApp("/");
  await expectArticles(nodeArticle, adaArticle);

  await user.click(screen.getByRole("button", { name: /filters/i }));
  await user.click(await screen.findByRole("combobox", { name: "Author" }));
  await user.click(await screen.findByRole("option", { name: "Ada Writer" }));

  await expectArticles(adaArticle);
  expect(authorQueries).toEqual([otherAuthor._id]);
});

test("filters by a day, sending whole days as valid dates", async () => {
  const dateQueries = [];
  serveArticles((query) => {
    if (query.has("startDate")) {
      dateQueries.push([query.getAll("startDate"), query.getAll("endDate")]);
    }
    return listResponse([nodeArticle]);
  });
  const user = renderApp("/");
  await expectArticles(nodeArticle);

  await user.click(screen.getByRole("button", { name: /filters/i }));
  await user.click(await screen.findByRole("button", { name: /pick a date/i }));
  await user.click((await screen.findAllByRole("button", { name: /15th/ }))[0]);

  await waitFor(() => expect(dateQueries).toHaveLength(1));
  const [[start], [end]] = dateQueries[0];
  expect(new Date(start).toISOString()).toBe(start);
  expect(new Date(start).getDate()).toBe(15);
  expect(new Date(start).getHours()).toBe(0);
  expect(new Date(end).getDate()).toBe(15);
  expect(new Date(end).getHours()).toBe(23);
});

test("filters by a topic family, sending all of its tags", async () => {
  server.use(
    http.get(apiUrl("/articles/tags"), () =>
      HttpResponse.json(["css", "postgres", "git", "coffee"]),
    ),
  );
  const tagQueries = [];
  serveArticles((query) => {
    if (query.has("tags")) tagQueries.push(query.get("tags"));
    return listResponse(
      query.get("tags") === "postgres,git" ? [cssArticle] : [nodeArticle, cssArticle],
    );
  });
  const user = renderApp("/");
  await expectArticles(nodeArticle, cssArticle);

  await user.click(await screen.findByRole("button", { name: "Tech" }));

  await expectArticles(cssArticle);
  expect(tagQueries).toEqual(["postgres,git"]);
  expect(screen.getByRole("button", { name: "Tech" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("says what a search found nothing for, and clears it", async () => {
  serveArticles((query) =>
    listResponse(query.get("search") === "sourdough" ? [] : [nodeArticle]),
  );
  const user = renderApp("/");
  await expectArticles(nodeArticle);

  await user.type(
    screen.getByPlaceholderText(/search articles/i),
    "sourdough",
  );

  expect(
    await screen.findByText('No articles match "sourdough"'),
  ).toBeInTheDocument();
  expect(screen.queryByText(/no articles yet/i)).not.toBeInTheDocument();

  await user.click(
    screen.getAllByRole("button", { name: "Clear search" }).at(-1),
  );

  await expectArticles(nodeArticle);
  expect(screen.getByPlaceholderText(/search articles/i)).toHaveValue("");
  // The search box's own delay doesn't bring the old search back
  await new Promise((resolve) => setTimeout(resolve, 600));
  await expectArticles(nodeArticle);
});

test("says when there are no articles at all", async () => {
  serveArticles(() => listResponse([]));

  renderApp("/");

  expect(await screen.findByText("No articles yet")).toBeInTheDocument();
});

test("the not found page searches the articles from the home page", async () => {
  serveArticles((query) =>
    listResponse(
      query.get("search") === "grid" ? [cssArticle] : [nodeArticle, cssArticle],
    ),
  );
  const user = renderApp("/no-such-page");
  expect(await screen.findByText("404 - Not Found")).toBeInTheDocument();

  await user.type(screen.getByRole("searchbox", { name: "Search articles" }), "grid");
  await user.click(screen.getByRole("button", { name: "Search" }));

  await expectArticles(cssArticle);
  expect(screen.getByPlaceholderText(/search articles/i)).toHaveValue("grid");
});
