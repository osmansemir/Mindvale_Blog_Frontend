import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeArticle, makeListArticle } from "./support/data";
import { apiUrl, server } from "./support/server";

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
