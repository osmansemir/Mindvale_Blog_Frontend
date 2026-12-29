import { screen, waitFor } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeArticle, makeListArticle } from "./support/data";
import { apiError, apiUrl, server } from "./support/server";

const draft = makeArticle({
  title: "Unfinished Thoughts",
  slug: "unfinished-thoughts",
  status: "draft",
  publishedAt: null,
});
const editAddress = `/articles/edit/${draft._id}`;

const titleField = () => screen.findByPlaceholderText("Title");
const textField = () => screen.getByPlaceholderText(/type your markdown/i);
const save = (user) => user.click(screen.getByRole("button", { name: "Save" }));

/** Waits until the editor has closed and my articles are open */
const expectEditorClosed = async () => {
  expect(
    await screen.findByRole("heading", { name: "My Articles" }),
  ).toBeInTheDocument();
  expect(screen.queryByPlaceholderText("Title")).not.toBeInTheDocument();
};

/** Serves the draft, and answers saving with `respond`. Returns what was sent. */
function serveDraft(respond = (body) => HttpResponse.json(body)) {
  const saved = [];
  const handleSave = async ({ request, params }) => {
    const body = await request.json();
    saved.push({ method: request.method, id: params.id, body });
    return respond({ ...draft, ...body });
  };
  server.use(
    http.get(apiUrl(`/articles/by-id/${draft._id}`), () =>
      HttpResponse.json(draft),
    ),
    http.get(apiUrl("/articles/my/articles"), () =>
      HttpResponse.json(listResponse([])),
    ),
    http.put(apiUrl("/articles/:id"), handleSave),
    http.post(apiUrl("/articles"), handleSave),
  );
  return saved;
}

/** Opens a new article and fills it in, without saving it */
async function writeArticle(title) {
  server.use(
    http.get(apiUrl("/articles/tags"), () => HttpResponse.json(["css"])),
  );
  signInAs("author");
  const user = renderApp("/articles/new");
  await user.type(await titleField(), title);
  await user.type(
    screen.getByPlaceholderText("Description"),
    "Layouts without a framework",
  );
  await user.type(textField(), "Grid places items in rows and columns.");
  await user.click(screen.getByPlaceholderText("#Tags"));
  await user.click(await screen.findByRole("option", { name: "css" }));
  return user;
}

test("saves an edited draft and closes the editor", async () => {
  const saved = serveDraft();
  signInAs("author");
  const user = renderApp(editAddress);

  await user.clear(await titleField());
  await user.type(await titleField(), "Finished Thoughts");
  await save(user);

  await expectEditorClosed();
  expect(saved).toEqual([
    {
      method: "PUT",
      id: draft._id,
      body: {
        title: "Finished Thoughts",
        slug: "finished-thoughts",
        description: draft.description,
        tags: draft.tags,
        markdown: draft.markdown,
      },
    },
  ]);
});

test("creates an article and closes the editor", async () => {
  const saved = serveDraft((body) => HttpResponse.json(body, { status: 201 }));
  const user = await writeArticle("CSS Grid");

  await save(user);

  await expectEditorClosed();
  expect(saved).toEqual([
    {
      method: "POST",
      id: undefined,
      body: {
        title: "CSS Grid",
        slug: "css-grid",
        description: "Layouts without a framework",
        tags: ["css"],
        markdown: "Grid places items in rows and columns.",
      },
    },
  ]);
});

test("keeps the text of an edit that couldn't be saved, and says why once", async () => {
  serveDraft(() =>
    apiError(400, "Validation failed", [
      { field: "markdown", message: "The text is too long" },
    ]),
  );
  signInAs("author");
  const user = renderApp(editAddress);
  await titleField();

  await user.type(textField(), " More.");
  await save(user);

  expect(await screen.findByText("The text is too long")).toBeInTheDocument();
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled(),
  );
  expect(textField()).toHaveValue(`${draft.markdown} More.`);
  expect(document.querySelectorAll("[data-sonner-toast]")).toHaveLength(1);
});

test("keeps the text of a new article that couldn't be saved", async () => {
  serveDraft(() =>
    apiError(500, "Something went wrong on our side. Please try again later."),
  );
  const user = await writeArticle("CSS Grid");

  await save(user);

  expect(
    await screen.findByText(/^something went wrong on our side/i),
  ).toBeInTheDocument();
  expect(await titleField()).toHaveValue("CSS Grid");
  expect(textField()).toHaveValue("Grid places items in rows and columns.");
  expect(document.querySelectorAll("[data-sonner-toast]")).toHaveLength(1);
});

test("keeps the editor open when the session expired, and says how to go on", async () => {
  serveDraft(() => apiError(401, "Not authorized"));
  signInAs("author");
  const user = renderApp(editAddress);
  await titleField();

  await save(user);

  expect(
    await screen.findByText(/sign in again in another tab/i),
  ).toBeInTheDocument();
  expect(textField()).toHaveValue(draft.markdown);
});

test("can't edit or save before the article has loaded", async () => {
  serveDraft();
  server.use(
    http.get(apiUrl(`/articles/by-id/${draft._id}`), async () => {
      await delay(100);
      return HttpResponse.json(draft);
    }),
  );
  signInAs("author");
  renderApp(editAddress);

  expect(await screen.findByText("Loading the article...")).toBeInTheDocument();
  expect(screen.queryByPlaceholderText("Title")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Save" })).toBeNull();

  expect(await titleField()).toHaveValue(draft.title);
  expect(textField()).toHaveValue(draft.markdown);
});

test("offers to load the article again after a failure", async () => {
  serveDraft();
  server.use(
    http.get(
      apiUrl(`/articles/by-id/${draft._id}`),
      () => apiError(500, "Internal server error"),
      { once: true },
    ),
  );
  signInAs("author");
  const user = renderApp(editAddress);

  const retry = await screen.findByRole("button", { name: "Try again" });
  expect(screen.queryByPlaceholderText("Title")).not.toBeInTheDocument();
  await user.click(retry);

  expect(await titleField()).toHaveValue(draft.title);
});

test.each([
  ["  Rock & Roll -- a_history!  ", "rock-roll-a-history"],
  ["- Café Müller -", "cafe-muller"],
])("makes a valid slug from the title %j", async (title, slug) => {
  const saved = serveDraft((body) => HttpResponse.json(body, { status: 201 }));
  const user = await writeArticle(title);

  await save(user);

  await expectEditorClosed();
  expect(saved[0].body.slug).toBe(slug);
});

test.each(["日本語の記事", "C++"])(
  "shows an error at the title %j, which gives no valid slug",
  async (title) => {
    const saved = serveDraft();
    const user = await writeArticle(title);

    await save(user);

    expect(
      await screen.findByText(/at least 3 letters \(a-z\) or digits/i),
    ).toBeInTheDocument();
    expect(await titleField()).toHaveAttribute("aria-invalid", "true");
    expect(saved).toEqual([]);
  },
);

test("keeps the slug when the title stays the same", async () => {
  const saved = serveDraft();
  server.use(
    http.get(apiUrl(`/articles/by-id/${draft._id}`), () =>
      HttpResponse.json({ ...draft, slug: "my-own-slug" }),
    ),
  );
  signInAs("author");
  const user = renderApp(editAddress);
  await titleField();

  await user.type(textField(), " More.");
  await save(user);

  await expectEditorClosed();
  expect(saved[0].body.slug).toBe("my-own-slug");
});

test("doesn't show a new draft on the home page", async () => {
  const published = makeListArticle({ title: "Already Online" });
  serveDraft((body) =>
    HttpResponse.json({ ...body, _id: "new-draft" }, { status: 201 }),
  );
  server.use(
    http.get(apiUrl("/articles"), () =>
      HttpResponse.json(listResponse([published])),
    ),
  );
  const user = await writeArticle("CSS Grid");
  await save(user);
  await expectEditorClosed();

  await user.click(screen.getAllByRole("link", { name: /home/i })[0]);

  expect(
    await screen.findByRole("link", { name: "Already Online" }),
  ).toBeInTheDocument();
  expect(screen.queryByText("CSS Grid")).not.toBeInTheDocument();
});

test("refuses a title that gives a reserved address, before sending it", async () => {
  const saved = serveDraft();
  const user = await writeArticle("Admin");

  await save(user);

  expect(
    await screen.findByText(/The address "admin" is reserved/),
  ).toBeInTheDocument();
  expect(saved).toEqual([]);
  expect(await titleField()).toHaveValue("Admin");
});

test("explains a 413 when an article is too large for the API", async () => {
  serveDraft(() => apiError(413, "request entity too large"));
  const user = await writeArticle("CSS Grid");

  await save(user);

  expect(await screen.findByText(/too large to send/i)).toBeInTheDocument();
  expect(textField()).toHaveValue("Grid places items in rows and columns.");
});
