import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeListArticle } from "./support/data";
import { apiError, apiUrl, server } from "./support/server";

const draft = makeListArticle({
  title: "Unfinished Thoughts",
  slug: "unfinished-thoughts",
  status: "draft",
  publishedAt: null,
});

/** Serves my articles, and answers deletions with `respond` */
function serveMyArticles(respond) {
  let articles = [draft];
  const deletedIds = [];
  server.use(
    http.get(apiUrl("/articles/my/articles"), () =>
      HttpResponse.json(listResponse(articles)),
    ),
    http.delete(apiUrl("/articles/:id"), ({ params }) => {
      deletedIds.push(params.id);
      const failure = respond?.();
      if (failure) return failure;
      articles = articles.filter((article) => article._id !== params.id);
      return HttpResponse.json({
        success: true,
        message: "Article deleted successfully",
      });
    }),
  );
  return deletedIds;
}

/** Opens my articles and asks to delete the draft, without confirming it */
async function askToDelete() {
  signInAs("author");
  const user = renderApp("/articles/my-articles");
  await user.click(await screen.findByRole("button", { name: "Delete" }));
  return { user, dialog: within(await screen.findByRole("alertdialog")) };
}

test("deletes an article after confirming", async () => {
  const deletedIds = serveMyArticles();
  const { user, dialog } = await askToDelete();
  expect(deletedIds).toEqual([]);

  await user.click(dialog.getByRole("button", { name: "Delete" }));

  expect(await screen.findByText("No articles found")).toBeInTheDocument();
  expect(screen.queryByText("Unfinished Thoughts")).not.toBeInTheDocument();
  expect(deletedIds).toEqual([draft._id]);
});

test("deletes nothing when the author cancels", async () => {
  const deletedIds = serveMyArticles();
  const { user, dialog } = await askToDelete();

  await user.click(dialog.getByRole("button", { name: "Cancel" }));

  await waitFor(() =>
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
  );
  expect(screen.getByText("Unfinished Thoughts")).toBeInTheDocument();
  expect(deletedIds).toEqual([]);
});

test("keeps an article that couldn't be deleted, and says why", async () => {
  const deletedIds = serveMyArticles(() =>
    apiError(409, "The article is being reviewed"),
  );
  const { user, dialog } = await askToDelete();

  await user.click(dialog.getByRole("button", { name: "Delete" }));

  expect(
    await screen.findAllByText("The article is being reviewed"),
  ).toHaveLength(1);
  await waitFor(() =>
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
  );
  expect(screen.getByText("Unfinished Thoughts")).toBeInTheDocument();
  expect(deletedIds).toEqual([draft._id]);
});

test.each(["draft", "pending", "approved", "rejected"])(
  "offers to view an article with the status %s",
  async (status) => {
    server.use(
      http.get(apiUrl("/articles/my/articles"), () =>
        HttpResponse.json(listResponse([{ ...draft, status }])),
      ),
    );
    signInAs("author");
    renderApp("/articles/my-articles");

    expect(await screen.findByRole("link", { name: "View" })).toHaveAttribute(
      "href",
      "/articles/unfinished-thoughts",
    );
  },
);

test.each([
  { role: "author", deletable: false },
  { role: "admin", deletable: true },
])(
  "offers to delete a published article: $deletable for an $role",
  async ({ role, deletable }) => {
    const published = makeListArticle({ title: "Out There" });
    server.use(
      http.get(apiUrl("/articles/my/articles"), () =>
        HttpResponse.json(listResponse([published, draft])),
      ),
    );
    signInAs(role);
    renderApp("/articles/my-articles");

    expect(await screen.findByText("Out There")).toBeInTheDocument();
    // The draft can always be deleted
    expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(
      deletable ? 2 : 1,
    );
  },
);
