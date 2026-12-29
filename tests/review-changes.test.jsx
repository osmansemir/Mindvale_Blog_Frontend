import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeArticle, makeListArticle } from "./support/data";
import { apiError, apiUrl, server } from "./support/server";

const ARTICLE_ID = "507f1f77bcf86cd799439011";
const REVISION = "0b8f0c52-3f0e-4a53-9d0c-0c4d4b1f7a11";
const LIVE_TEXT = "Node.js runs JavaScript on the server.";
const PROPOSED_TEXT = "Node.js runs JavaScript outside the browser.";

const severalChanges = {
  title: "Node.js from Scratch",
  slug: "nodejs-from-scratch",
  tags: ["nodejs", "backend"],
  featured: true,
  markdown: `# Getting Started\n\n${PROPOSED_TEXT}`,
};
const textChange = { markdown: severalChanges.markdown };

const waitingChanges = (changes, revision = REVISION) => ({
  changes,
  revision,
  status: "pending",
  submittedAt: "2025-10-20T12:00:00.000Z",
});

/** A queue item for the changes. The list leaves out the full text. */
const makeItem = (changes, revision = REVISION) => {
  const { markdown: _, ...listed } = changes;
  return makeListArticle({
    reviewType: "changes",
    revision,
    pendingChanges: waitingChanges(listed, revision),
  });
};

const makeChangedArticle = (changes, revision) =>
  makeArticle({ pendingChanges: waitingChanges(changes, revision) });

const serveQueue = (respond) =>
  server.use(
    http.get(apiUrl("/articles/admin/pending"), () =>
      HttpResponse.json(listResponse(respond())),
    ),
  );

const serveArticle = (respond) =>
  server.use(
    http.get(apiUrl(`/articles/by-id/${ARTICLE_ID}`), () =>
      HttpResponse.json(respond()),
    ),
  );

/** Opens the changes from the queue, and waits for their full version */
const openChanges = async (user) => {
  await user.click(await screen.findByRole("link", { name: /review/i }));
  await screen.findByRole("heading", { level: 1, name: /^changes to/i });
};

/** The two versions of a changed field, by its label */
const getVersions = (label) => {
  const field = within(screen.getByRole("region", { name: label }));
  return {
    current: field.getByRole("group", { name: "Current" }),
    proposed: field.getByRole("group", { name: "Proposed" }),
  };
};

const getFieldNames = () =>
  screen
    .getAllByRole("region")
    .filter((region) => within(region).queryByRole("group", { name: "Current" }))
    .map((region) => within(region).getAllByRole("heading")[0].textContent);

test("compares the current and proposed values of the changed fields only", async () => {
  signInAs("admin");
  serveQueue(() => [makeItem(severalChanges)]);
  serveArticle(() => makeChangedArticle(severalChanges));
  const user = renderApp("/admin/review-queue");
  expect(await screen.findByRole("link", { name: /review/i })).toBeVisible();
  expect(screen.queryByText(/only the text/i)).not.toBeInTheDocument();

  await openChanges(user);

  expect(getFieldNames()).toEqual([
    "Title",
    "Address",
    "Tags",
    "Featured",
    "Text",
  ]);
  const title = getVersions("Title");
  expect(title.current).toHaveTextContent("Getting Started with Node.js");
  expect(title.proposed).toHaveTextContent("Node.js from Scratch");
  const address = getVersions("Address");
  expect(address.current).toHaveTextContent("/articles/getting-started-with-nodejs");
  expect(address.proposed).toHaveTextContent("/articles/nodejs-from-scratch");
  const tags = getVersions("Tags");
  expect(within(tags.current).getByText("javascript")).toBeInTheDocument();
  expect(within(tags.proposed).getByText("backend")).toBeInTheDocument();
  const featured = getVersions("Featured");
  expect(featured.current).toHaveTextContent("No");
  expect(featured.proposed).toHaveTextContent("Yes");
  const text = getVersions("Text");
  expect(within(text.current).getByText(LIVE_TEXT)).toBeInTheDocument();
  expect(within(text.proposed).getByText(PROPOSED_TEXT)).toBeInTheDocument();
});

test("says in the queue when only the text changed", async () => {
  signInAs("admin");
  serveQueue(() => [makeItem(textChange)]);
  serveArticle(() => makeChangedArticle(textChange));
  const user = renderApp("/admin/review-queue");
  expect(await screen.findByText(/only the text/i)).toBeInTheDocument();

  await openChanges(user);

  expect(getFieldNames()).toEqual(["Text"]);
});

test("shows removed tags and a language that wasn't set", async () => {
  signInAs("admin");
  const changes = { tags: [], language: "tr" };
  serveQueue(() => [makeItem(changes)]);
  serveArticle(() => ({
    ...makeChangedArticle(changes),
    language: undefined,
  }));
  const user = renderApp("/admin/review-queue");

  await openChanges(user);

  expect(getVersions("Tags").proposed).toHaveTextContent("None");
  expect(getVersions("Language").current).toHaveTextContent("None");
  expect(getVersions("Language").proposed).toHaveTextContent("tr");
});

/** Records the decisions sent to the API, and answers with `respond` */
const recordDecisions = (action, respond) => {
  const bodies = [];
  server.use(
    http.post(apiUrl(`/articles/${ARTICLE_ID}/${action}`), async ({ request }) => {
      bodies.push(await request.json());
      return respond();
    }),
  );
  return bodies;
};

const REASON = "Please add sources";

const approve = async (user) => {
  await user.click(screen.getByRole("button", { name: "Approve Changes" }));
  const dialog = await screen.findByRole("alertdialog", {
    name: "Approve Changes?",
  });
  expect(dialog).toHaveTextContent(/changes to.*replace the published version/i);
  await user.click(
    within(dialog).getByRole("button", { name: "Approve Changes" }),
  );
};

const reject = async (user) => {
  await user.click(screen.getByRole("button", { name: "Reject Changes" }));
  const dialog = await screen.findByRole("dialog", { name: "Reject Changes" });
  expect(dialog).toHaveTextContent(/published article stays online/i);
  await user.type(within(dialog).getByRole("textbox"), REASON);
  await user.click(
    within(dialog).getByRole("button", { name: "Reject Changes" }),
  );
};

const DECISIONS = [
  {
    action: "approve",
    decide: approve,
    body: { revision: REVISION },
    message: "Changes approved successfully",
    reviewed: makeArticle(severalChanges),
    result: /changes to "Getting Started with Node.js" are now online/i,
    titleOnline: "Node.js from Scratch",
    slugOnline: "nodejs-from-scratch",
  },
  {
    action: "reject",
    decide: reject,
    body: { reason: REASON, revision: REVISION },
    message: "Changes rejected",
    reviewed: makeArticle({
      pendingChanges: {
        ...waitingChanges(severalChanges),
        status: "rejected",
        rejectionReason: REASON,
      },
    }),
    result: /changes to "Getting Started with Node.js" have been rejected/i,
    titleOnline: "Getting Started with Node.js",
    slugOnline: "getting-started-with-nodejs",
  },
];

test.each(DECISIONS)(
  "$action sends the revision of the changes, and the article stays online",
  async ({
    action,
    decide,
    body,
    message,
    reviewed,
    result,
    titleOnline,
    slugOnline,
  }) => {
    signInAs("admin");
    let waiting = [makeItem(severalChanges)];
    let online = makeListArticle();
    server.use(
      http.get(apiUrl("/articles"), () =>
        HttpResponse.json(listResponse([online])),
      ),
    );
    serveQueue(() => waiting);
    serveArticle(() => makeChangedArticle(severalChanges));
    const decisions = recordDecisions(action, () => {
      waiting = [];
      online = { ...online, title: titleOnline, slug: slugOnline };
      return HttpResponse.json({ message, article: reviewed });
    });
    const user = renderApp("/admin/review-queue");
    await openChanges(user);

    await decide(user);

    expect(await screen.findByText("Nothing to review")).toBeInTheDocument();
    expect(screen.getByText(result)).toBeInTheDocument();
    expect(decisions).toEqual([body]);

    await user.click(screen.getAllByRole("link", { name: /home/i })[0]);
    expect(
      await screen.findByRole("link", { name: titleOnline }),
    ).toHaveAttribute("href", `/articles/${slugOnline}`);
  },
);

const SLUG_TAKEN =
  'Another article already uses the slug "nodejs-from-scratch". Nothing was changed.';

test("shows the API's message when the proposed slug is taken", async () => {
  signInAs("admin");
  serveQueue(() => [makeItem(severalChanges)]);
  serveArticle(() => makeChangedArticle(severalChanges));
  const decisions = recordDecisions("approve", () => apiError(409, SLUG_TAKEN));
  const user = renderApp("/admin/review-queue");
  await openChanges(user);

  await approve(user);

  expect(await screen.findAllByText(SLUG_TAKEN)).toHaveLength(1);
  expect(
    await screen.findByRole("button", { name: "Reject Changes" }),
  ).toBeInTheDocument();
  expect(getVersions("Address").current).toHaveTextContent(
    "/articles/getting-started-with-nodejs",
  );
  expect(screen.queryByText(/are now online/i)).not.toBeInTheDocument();
  expect(decisions).toHaveLength(1);
});

const OUTDATED =
  "This was edited or reviewed after you opened it. Load the latest version.";

test.each(DECISIONS)(
  "shows the latest changes when it can't $action edited ones",
  async ({ action, decide }) => {
    signInAs("admin");
    const newRevision = "5d3c1f0e-8a57-4b0e-9c57-2f1f3f0f8b22";
    const newChanges = { title: "Node.js in Depth" };
    let latest = [severalChanges, REVISION];
    serveQueue(() => [makeItem(...latest)]);
    serveArticle(() => makeChangedArticle(...latest));
    const decisions = recordDecisions(action, () => {
      latest = [newChanges, newRevision];
      return apiError(409, OUTDATED);
    });
    const user = renderApp("/admin/review-queue");
    await openChanges(user);

    await decide(user);

    expect(await screen.findByText("Node.js in Depth")).toBeInTheDocument();
    expect(getFieldNames()).toEqual(["Title"]);
    expect(screen.getAllByText(OUTDATED)).toHaveLength(1);
    expect(decisions).toHaveLength(1);

    await decide(user);
    await waitFor(() => expect(decisions).toHaveLength(2));
    expect(decisions[1].revision).toBe(newRevision);
    await screen.findByText("Node.js in Depth");
  },
);

test.each([
  ["withdrawn", undefined],
  ["rejected", { ...waitingChanges(severalChanges), status: "rejected" }],
])(
  "goes back to the queue when the changes were %s before they opened",
  async (_, pendingChanges) => {
    signInAs("admin");
    let waiting = [makeItem(severalChanges)];
    serveQueue(() => waiting);
    serveArticle(() => {
      waiting = [];
      return makeArticle({ pendingChanges });
    });
    const user = renderApp("/admin/review-queue");

    await user.click(await screen.findByRole("link", { name: /review/i }));

    expect(await screen.findByText(/isn't in the queue/i)).toHaveTextContent(
      /withdrawn/,
    );
    expect(screen.getByText("Nothing to review")).toBeInTheDocument();
  },
);

test.each([
  ["its proposed language", { language: "tr" }, "tr"],
  ["the article's language", {}, "en"],
])("marks the proposed text with %s", async (_, otherChanges, language) => {
  signInAs("admin");
  const changes = { ...textChange, ...otherChanges };
  serveQueue(() => [makeItem(changes)]);
  serveArticle(() => makeChangedArticle(changes));
  const user = renderApp("/admin/review-queue");

  await openChanges(user);

  const text = getVersions("Text");
  expect(
    within(text.current).getByText(LIVE_TEXT).closest("[lang]"),
  ).toHaveAttribute("lang", "en");
  expect(
    within(text.proposed).getByText(PROPOSED_TEXT).closest("[lang]"),
  ).toHaveAttribute("lang", language);
});
