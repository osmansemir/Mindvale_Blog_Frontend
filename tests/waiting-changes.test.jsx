import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { typeInText } from "./support/editor";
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

test("starts from rejected changes, and saving submits them again", async () => {
  const setArticle = serveMyArticle({ ...live, pendingChanges: rejected });
  const saved = [];
  server.use(
    http.get(apiUrl(`/articles/by-id/${live._id}`), () =>
      HttpResponse.json({ ...live, pendingChanges: rejected }),
    ),
    http.put(apiUrl(`/articles/${live._id}`), async ({ request }) => {
      saved.push(await request.json());
      const queued = { ...live, pendingChanges: waiting };
      setArticle(queued);
      return HttpResponse.json(queued, { status: 202 });
    }),
  );
  const user = openMyArticles();
  await user.click(await screen.findByRole("link", { name: "Edit" }));
  expect(await screen.findByPlaceholderText("Title")).toHaveValue(
    "CSS Grid in Depth",
  );

  await typeInText(
    user,
    " In depth.",
  );
  await user.click(screen.getByRole("button", { name: "Save" }));

  expect(
    await screen.findByText("Changes waiting for review"),
  ).toBeInTheDocument();
  expect(screen.queryByText("Changes rejected")).not.toBeInTheDocument();
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({
    title: "CSS Grid in Depth",
    slug: "css-grid-in-depth",
    markdown: `${live.markdown} In depth.`,
  });
});

/** Answers withdrawals with `respond`. Returns the IDs they were sent for. */
function serveWithdrawal(respond) {
  const withdrawnIds = [];
  server.use(
    http.delete(apiUrl("/articles/:id/pending-changes"), ({ params }) => {
      withdrawnIds.push(params.id);
      return respond();
    }),
  );
  return withdrawnIds;
}

/** Opens my articles and asks to withdraw the changes, without confirming it */
async function askToWithdraw() {
  const user = openMyArticles();
  await user.click(
    await screen.findByRole("button", { name: "Withdraw changes" }),
  );
  return { user, dialog: within(await screen.findByRole("alertdialog")) };
}

test("withdraws waiting changes after confirming", async () => {
  const setArticle = serveMyArticle({ ...live, pendingChanges: waiting });
  const withdrawnIds = serveWithdrawal(() => {
    setArticle(live);
    return HttpResponse.json({ message: "Changes withdrawn", article: live });
  });
  const { user, dialog } = await askToWithdraw();
  expect(withdrawnIds).toEqual([]);

  await user.click(dialog.getByRole("button", { name: "Withdraw" }));

  expect(
    await screen.findByText(/changes withdrawn.*original is still online/i),
  ).toBeInTheDocument();
  await waitFor(() =>
    expect(
      screen.queryByText("Changes waiting for review"),
    ).not.toBeInTheDocument(),
  );
  expect(withdrawnIds).toEqual([live._id]);
  expect(screen.getByText("Approved", { selector: "div" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "View" })).toHaveAttribute(
    "href",
    "/articles/learn-css-grid",
  );
  expect(
    screen.queryByRole("button", { name: "Withdraw changes" }),
  ).not.toBeInTheDocument();
});

test("withdraws nothing when the author cancels", async () => {
  serveMyArticle({ ...live, pendingChanges: waiting });
  const withdrawnIds = serveWithdrawal(() => apiError(500, "Unexpected"));
  const { user, dialog } = await askToWithdraw();

  await user.click(dialog.getByRole("button", { name: "Cancel" }));

  await waitFor(() =>
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
  );
  expect(screen.getByText("Changes waiting for review")).toBeInTheDocument();
  expect(withdrawnIds).toEqual([]);
});

test.each([
  ["rejected changes", { ...live, pendingChanges: rejected }],
  ["an article without changes", live],
])("doesn't offer to withdraw %s", async (_case, article) => {
  serveMyArticle(article);
  openMyArticles();

  expect(await screen.findByText("CSS Grid")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Withdraw changes" }),
  ).not.toBeInTheDocument();
});

const approved = { ...live, ...waiting.changes };

test.each([
  ["approved", approved, "CSS Grid in Depth"],
  ["rejected", { ...live, pendingChanges: rejected }, "Changes rejected"],
])(
  "shows the API's message and the latest list when the changes were %s meanwhile",
  async (_case, reviewed, latestText) => {
    // The API answers the same in both cases
    const message = "No changes are waiting for review";
    const setArticle = serveMyArticle({ ...live, pendingChanges: waiting });
    serveWithdrawal(() => {
      setArticle(reviewed);
      return apiError(400, message);
    });
    const { user, dialog } = await askToWithdraw();

    await user.click(dialog.getByRole("button", { name: "Withdraw" }));

    expect(await screen.findByText(latestText)).toBeInTheDocument();
    expect(screen.getAllByText(message)).toHaveLength(1);
    expect(
      screen.queryByText("Changes waiting for review"),
    ).not.toBeInTheDocument();
  },
);

test("keeps the waiting changes when withdrawing fails", async () => {
  serveMyArticle({ ...live, pendingChanges: waiting });
  serveWithdrawal(() => HttpResponse.error());
  const { user, dialog } = await askToWithdraw();

  await user.click(dialog.getByRole("button", { name: "Withdraw" }));

  expect(await screen.findAllByText(/network error/i)).toHaveLength(1);
  expect(
    await screen.findByText("Changes waiting for review"),
  ).toBeInTheDocument();
  expect(screen.queryByText(/changes withdrawn/i)).not.toBeInTheDocument();
});
