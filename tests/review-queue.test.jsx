import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeArticle, makeListArticle } from "./support/data";
import { apiError, apiUrl, server } from "./support/server";

const pending = {
  status: "pending",
  publishedAt: null,
  submittedAt: "2025-10-18T10:00:00.000Z",
};

const newArticle = makeListArticle({
  ...pending,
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

const FULL_TEXT = "Node.js runs JavaScript on the server.";

/** Answers requests for the new article's full version with `respond` */
const serveNewArticle = (respond) =>
  server.use(
    http.get(apiUrl(`/articles/by-id/${newArticle._id}`), () => respond()),
  );

/** Records the bodies sent to `path`, and answers with `respond` */
const recordPosts = (path, respond) => {
  const bodies = [];
  server.use(
    http.post(apiUrl(path), async ({ request }) => {
      bodies.push(await request.json());
      return respond();
    }),
  );
  return bodies;
};

const openItem = async (user, title) =>
  user.click(
    within(await findItem(title)).getByRole("link", { name: /review/i }),
  );

const queryDecisions = () =>
  screen.queryAllByRole("button", { name: /^(approve|reject)/i });

test("approves the version that was read", async () => {
  signInAs("admin");
  let waiting = [newArticle, changedArticle];
  serveQueue(() => HttpResponse.json(listResponse(waiting)));
  let showText;
  const textRequested = new Promise((resolve) => (showText = resolve));
  serveNewArticle(() => textRequested);
  const approvals = recordPosts(`/articles/${newArticle._id}/approve`, () => {
    waiting = [changedArticle];
    return HttpResponse.json({
      message: "Article approved successfully",
      article: makeArticle(),
    });
  });
  const user = renderApp("/admin/review-queue");

  await openItem(user, newArticle.title);
  expect(await screen.findByText(/loading the article/i)).toBeInTheDocument();
  expect(queryDecisions()).toEqual([]);
  showText(HttpResponse.json(makeArticle(pending)));

  expect(await screen.findByText(FULL_TEXT)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Approve" }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Approve",
    }),
  );

  expect(await findItem(changedArticle.title)).toBeInTheDocument();
  expect(
    screen.queryByRole("article", { name: newArticle.title }),
  ).not.toBeInTheDocument();
  expect(approvals).toEqual([{ revision: "2025-10-18T10:00:00.000Z" }]);
});

const serveFullText = () =>
  serveNewArticle(() => HttpResponse.json(makeArticle(pending)));

test("rejects the version that was read, with a reason of 10 to 500 characters", async () => {
  signInAs("admin");
  let waiting = [newArticle];
  serveQueue(() => HttpResponse.json(listResponse(waiting)));
  serveFullText();
  const rejections = recordPosts(`/articles/${newArticle._id}/reject`, () => {
    waiting = [];
    return HttpResponse.json({
      message: "Article rejected",
      article: makeArticle({ ...pending, status: "rejected" }),
    });
  });
  const user = renderApp("/admin/review-queue");
  await openItem(user, newArticle.title);
  await screen.findByText(FULL_TEXT);

  await user.click(screen.getByRole("button", { name: "Reject" }));
  const reason = await screen.findByRole("textbox", { name: /reason/i });
  const submit = screen.getByRole("button", { name: "Reject Article" });
  await user.type(reason, "   short   ");
  await user.click(submit);
  expect(await screen.findByText(/at least 10 characters/i)).toBeInTheDocument();

  await user.clear(reason);
  await user.click(reason);
  await user.paste("x".repeat(501));
  await user.click(submit);
  expect(await screen.findByText(/not exceed 500/i)).toBeInTheDocument();
  expect(rejections).toEqual([]);

  await user.clear(reason);
  await user.paste(`  ${"x".repeat(500)}  `);
  await user.click(submit);

  expect(await screen.findByText("Nothing to review")).toBeInTheDocument();
  expect(rejections).toEqual([
    { reason: "x".repeat(500), revision: "2025-10-18T10:00:00.000Z" },
  ]);
});

const OUTDATED =
  "This was edited or reviewed after you opened it. Load the latest version.";

test.each(["approve", "reject"])(
  "shows the latest version when it can't %s an edited article",
  async (action) => {
    signInAs("admin");
    let isEdited = false;
    const loads = [];
    serveQueue(() => {
      loads.push("queue");
      return HttpResponse.json(
        listResponse([
          isEdited
            ? { ...newArticle, revision: "2025-10-18T11:30:00.000Z" }
            : newArticle,
        ]),
      );
    });
    serveNewArticle(() => {
      loads.push("article");
      return HttpResponse.json(
        makeArticle({
          ...pending,
          ...(isEdited && { markdown: "The edited text." }),
        }),
      );
    });
    const decisions = recordPosts(
      `/articles/${newArticle._id}/${action}`,
      () => {
        isEdited = true;
        return apiError(409, OUTDATED);
      },
    );
    const user = renderApp("/admin/review-queue");
    await openItem(user, newArticle.title);
    await screen.findByText(FULL_TEXT);
    loads.length = 0;

    const decide = async () => {
      if (action === "approve") {
        await user.click(screen.getByRole("button", { name: "Approve" }));
        await user.click(
          within(await screen.findByRole("alertdialog")).getByRole("button", {
            name: "Approve",
          }),
        );
      } else {
        await user.click(screen.getByRole("button", { name: "Reject" }));
        await user.type(
          await screen.findByRole("textbox", { name: /reason/i }),
          "Please add sources",
        );
        await user.click(screen.getByRole("button", { name: "Reject Article" }));
      }
    };
    await decide();

    expect(await screen.findByText("The edited text.")).toBeInTheDocument();
    expect(screen.getAllByText(OUTDATED)).toHaveLength(1);
    expect(screen.queryByText(FULL_TEXT)).not.toBeInTheDocument();
    expect(loads).toEqual(["queue", "article"]);
    expect(decisions).toHaveLength(1);

    await decide();
    await waitFor(() => expect(decisions).toHaveLength(2));
    expect(decisions.map(({ revision }) => revision)).toEqual([
      "2025-10-18T10:00:00.000Z",
      "2025-10-18T11:30:00.000Z",
    ]);
    await screen.findByText("The edited text.");
  },
);

test("goes back to the queue when somebody else reviewed the article", async () => {
  signInAs("admin");
  let waiting = [newArticle, changedArticle];
  serveQueue(() => HttpResponse.json(listResponse(waiting)));
  serveFullText();
  recordPosts(`/articles/${newArticle._id}/approve`, () => {
    waiting = [changedArticle];
    // The API answers 409 only while something is still waiting
    return apiError(400, "Nothing is waiting for review on this article");
  });
  const user = renderApp("/admin/review-queue");
  await openItem(user, newArticle.title);
  await screen.findByText(FULL_TEXT);

  await user.click(screen.getByRole("button", { name: "Approve" }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Approve",
    }),
  );

  expect(await findItem(changedArticle.title)).toBeInTheDocument();
  expect(screen.getByText(/isn't in the queue/i)).toBeInTheDocument();
});

test("offers no decision when the text fails to load, and tries again", async () => {
  signInAs("admin");
  serveQueue(() => HttpResponse.json(listResponse([newArticle])));
  serveNewArticle(() => apiError(500, "Internal server error"));
  const user = renderApp("/admin/review-queue");
  await openItem(user, newArticle.title);

  const retry = await screen.findByRole("button", { name: /try again/i });
  expect(queryDecisions()).toEqual([]);
  serveFullText();
  await user.click(retry);

  expect(await screen.findByText(FULL_TEXT)).toBeInTheDocument();
  expect(queryDecisions()).toHaveLength(2);
});

test("keeps the typed reason when the article was edited meanwhile", async () => {
  signInAs("admin");
  const edited = { ...newArticle, revision: "2025-10-18T11:30:00.000Z" };
  let waiting = [newArticle, changedArticle];
  serveQueue(() => HttpResponse.json(listResponse(waiting)));
  serveFullText();
  server.use(
    http.get(apiUrl(`/articles/by-id/${changedArticle._id}`), () =>
      HttpResponse.json(makeArticle(changedArticle)),
    ),
  );
  const rejections = recordPosts(`/articles/${newArticle._id}/reject`, () => {
    waiting = [edited, changedArticle];
    return apiError(409, OUTDATED);
  });
  const user = renderApp("/admin/review-queue");
  await openItem(user, newArticle.title);
  await user.click(await screen.findByRole("button", { name: "Reject" }));
  await user.type(
    await screen.findByRole("textbox", { name: /reason/i }),
    "Please add sources",
  );
  await user.click(screen.getByRole("button", { name: "Reject Article" }));
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );

  await user.click(await screen.findByRole("button", { name: "Reject" }));
  expect(await screen.findByRole("textbox", { name: /reason/i })).toHaveValue(
    "Please add sources",
  );
  expect(rejections).toHaveLength(1);

  // The reason is about this article only
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  await user.click(screen.getByRole("link", { name: /back to the queue/i }));
  await openItem(user, changedArticle.title);
  await user.click(
    await screen.findByRole("button", { name: "Reject Changes" }),
  );
  expect(await screen.findByRole("textbox", { name: /reason/i })).toHaveValue(
    "",
  );
});

test("doesn't say that an item beyond the first 100 was reviewed", async () => {
  signInAs("admin");
  serveQueue(() =>
    HttpResponse.json(listResponse([newArticle], { limit: 100, totalItems: 120 })),
  );
  renderApp("/admin/review-queue?article=507f1f77bcf86cd799439099");

  expect(
    await screen.findByText(/one of the items below/i),
  ).toHaveTextContent(/still be waiting further back/i);
});
