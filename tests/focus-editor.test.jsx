import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse } from "./support/data";
import { articleText, textBox, textEditor, typeInText } from "./support/editor";
import { apiUrl, server } from "./support/server";

const NEW_ID = "507f1f77bcf86cd799439099";

/** Serves a new article's saving and submitting. Returns what was sent. */
function serveNewArticle() {
  const sent = [];
  server.use(
    http.get(apiUrl("/articles/tags"), () => HttpResponse.json(["css"])),
    http.get(apiUrl("/articles/my/articles"), () =>
      HttpResponse.json(listResponse([])),
    ),
    http.post(apiUrl("/articles"), async ({ request }) => {
      const body = await request.json();
      sent.push({ path: "/articles", body });
      return HttpResponse.json(
        { ...body, _id: NEW_ID, status: "draft" },
        { status: 201 },
      );
    }),
    http.post(apiUrl("/articles/:id/submit"), ({ params }) => {
      sent.push({ path: `/articles/${params.id}/submit` });
      return HttpResponse.json({ _id: params.id, status: "pending" });
    }),
  );
  return sent;
}

/** Opens a new article and fills in all but the text */
async function startArticle() {
  signInAs("author");
  const user = renderApp("/articles/new");
  await user.type(await screen.findByPlaceholderText("Title"), "CSS Grid");
  await user.type(
    screen.getByPlaceholderText("Description"),
    "Layouts without a framework",
  );
  await user.click(screen.getByPlaceholderText("#Tags"));
  await user.click(await screen.findByRole("option", { name: "css" }));
  return user;
}

test("sends a new article for review after saving it", async () => {
  const sent = serveNewArticle();
  const user = await startArticle();
  await typeInText(user, "Grid places items in rows and columns.");

  await user.click(
    screen.getAllByRole("button", { name: "Send for review" })[0],
  );

  expect(
    await screen.findByRole("heading", { name: "My Articles" }),
  ).toBeInTheDocument();
  expect(sent.map(({ path }) => path)).toEqual([
    "/articles",
    `/articles/${NEW_ID}/submit`,
  ]);
  expect(await screen.findByText("Sent for review")).toBeInTheDocument();
});

test("saves Arabic text exactly as typed, with its language", async () => {
  const sent = serveNewArticle();
  const user = await startArticle();
  await user.selectOptions(screen.getByLabelText("Language"), "ar");
  const text = "## ما الذي تغيّر\n\nتوقفت عن **اتباع** الساعة.\n\n- [ ] خبز";
  await typeInText(user, text);

  expect(textBox()).toHaveAttribute("lang", "ar");
  expect(
    screen.getByPlaceholderText("Title").closest("[lang]"),
  ).toHaveAttribute("lang", "ar");

  await user.click(screen.getByRole("button", { name: "Save" }));

  expect(
    await screen.findByRole("heading", { name: "My Articles" }),
  ).toBeInTheDocument();
  expect(sent[0].body).toMatchObject({ language: "ar", markdown: text });
});

test("the formatting bar types markdown around the selection", async () => {
  serveNewArticle();
  const user = await startArticle();
  await typeInText(user, "A loud word");
  const editor = textEditor();
  editor.dispatch({ selection: { anchor: 2, head: 6 } });

  await user.click(screen.getByRole("button", { name: "Bold" }));
  expect(articleText()).toBe("A **loud** word");

  await user.click(screen.getByRole("button", { name: "Heading" }));
  expect(articleText()).toBe("## A **loud** word");
});

test("Preview shows the article as the article page does", async () => {
  serveNewArticle();
  const user = await startArticle();
  await typeInText(user, "## What changed\n\nI stopped following the clock.");

  await user.click(screen.getByRole("button", { name: "Preview" }));

  const preview = screen.getByRole("region", { name: "Preview" });
  expect(
    within(preview).getByRole("heading", { name: "CSS Grid" }),
  ).toBeInTheDocument();
  expect(
    within(preview).getByRole("heading", { name: "What changed" }),
  ).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Write" }));
  expect(articleText()).toBe(
    "## What changed\n\nI stopped following the clock.",
  );
});

test("the details say what's still missing before review", async () => {
  serveNewArticle();
  signInAs("author");
  const user = renderApp("/articles/new");
  await screen.findByPlaceholderText("Title");

  const details = screen.getByRole("complementary", { name: "Details" });
  expect(within(details).getAllByText(/still to do/)).toHaveLength(4);
  expect(
    screen.getByRole("button", { name: "Details, 4 to fix" }),
  ).toBeInTheDocument();

  await user.type(screen.getByPlaceholderText("Title"), "CSS Grid");
  expect(within(details).getAllByText(/still to do/)).toHaveLength(3);
  expect(
    screen.getByRole("button", { name: "Details, 3 to fix" }),
  ).toBeInTheDocument();
});

test("asks before leaving with changes that aren't saved", async () => {
  serveNewArticle();
  signInAs("author");
  const user = renderApp("/articles/new");
  await user.type(await screen.findByPlaceholderText("Title"), "CSS Grid");

  await user.click(screen.getByRole("button", { name: "My articles" }));
  expect(
    await screen.findByRole("alertdialog", { name: "Leave without saving?" }),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Leave" }));

  expect(
    await screen.findByRole("heading", { name: "My Articles" }),
  ).toBeInTheDocument();
});
