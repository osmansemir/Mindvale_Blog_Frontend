import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { expect, test } from "vitest";
import { renderApp, signInAs } from "./support/app";
import { listResponse, makeArticle, makeListArticle } from "./support/data";
import { apiUrl, server } from "./support/server";

const published = makeListArticle();
const waiting = makeListArticle({
  _id: "507f1f77bcf86cd799439014",
  title: "CSS Grid by Example",
  slug: "css-grid-by-example",
  status: "pending",
  publishedAt: null,
  submittedAt: "2025-10-20T10:00:00.000Z",
});
const REVISION = "2025-10-20T10:00:00.000Z";

/** Serves these articles from every list, and applies approvals and deletions */
function serveBlog(articles) {
  const withStatus = (status) =>
    articles.filter((article) => article.status === status);
  server.use(
    http.get(apiUrl("/articles"), ({ request }) => {
      const query = new URL(request.url).searchParams;
      const page = Number(query.get("page"));
      const limit = Number(query.get("limit"));
      const listed = withStatus(query.get("status") ?? "approved");
      return HttpResponse.json(
        listResponse(listed.slice((page - 1) * limit, page * limit), {
          page,
          limit,
          totalItems: listed.length,
        }),
      );
    }),
    http.get(apiUrl("/articles/my/articles"), () =>
      HttpResponse.json(listResponse(articles, { limit: 100 })),
    ),
    http.get(apiUrl("/articles/admin/pending"), () =>
      HttpResponse.json(
        listResponse(
          withStatus("pending").map((article) => ({
            ...article,
            reviewType: "new",
            revision: REVISION,
          })),
        ),
      ),
    ),
    http.get(apiUrl("/articles/by-id/:id"), ({ params }) =>
      HttpResponse.json(
        makeArticle(articles.find((article) => article._id === params.id)),
      ),
    ),
    http.post(apiUrl("/articles/:id/approve"), ({ params }) => {
      articles = articles.map((article) =>
        article._id === params.id
          ? {
              ...article,
              status: "approved",
              publishedAt: "2025-10-21T10:00:00.000Z",
            }
          : article,
      );
      return HttpResponse.json({
        message: "Article approved successfully",
        article: articles.find((article) => article._id === params.id),
      });
    }),
    http.delete(apiUrl("/articles/:id"), ({ params }) => {
      articles = articles.filter((article) => article._id !== params.id);
      return HttpResponse.json({
        success: true,
        message: "Article deleted successfully",
      });
    }),
  );
}

const openFromMenu = async (user, name) => {
  await user.click(await screen.findByRole("button", { name: "Test admin" }));
  await user.click(await screen.findByRole("menuitem", { name }));
};

const openHome = (user) =>
  user.click(screen.getByRole("link", { name: "Mindvale" }));

const approveWaiting = async (user) => {
  await user.click(await screen.findByRole("link", { name: "Review" }));
  await user.click(await screen.findByRole("button", { name: "Approve" }));
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Approve",
    }),
  );
  await screen.findByText("Nothing to review");
};

const deleteFirst = async (user) => {
  const [button] = await screen.findAllByRole("button", { name: "Delete" });
  await user.click(button);
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Delete",
    }),
  );
  await waitFor(() => expect(button).not.toBeInTheDocument());
};

test("shows a newly approved article on the home page", async () => {
  signInAs("admin");
  serveBlog([published, waiting]);
  const user = renderApp("/");
  expect(await screen.findByText("Showing 1 of 1 article")).toBeInTheDocument();

  await openFromMenu(user, "Review Queue");
  await approveWaiting(user);
  await openHome(user);

  expect(
    await screen.findByText("Showing 2 of 2 articles"),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: waiting.title })).toBeInTheDocument();
});

test("counts the articles again after deleting one", async () => {
  signInAs("admin");
  serveBlog([published, { ...waiting, status: "approved" }]);
  const user = renderApp("/");
  expect(
    await screen.findByText("Showing 2 of 2 articles"),
  ).toBeInTheDocument();

  await openFromMenu(user, "My Articles");
  await deleteFirst(user);
  await openHome(user);

  expect(await screen.findByText("Showing 1 of 1 article")).toBeInTheDocument();
});

test("goes to the last page when deleting emptied the open one", async () => {
  signInAs("admin");
  serveBlog(
    Array.from({ length: 11 }, (_, index) =>
      makeListArticle({
        _id: `507f1f77bcf86cd7994391${index + 10}`,
        title: `Article ${index + 1}`,
        slug: `article-${index + 1}`,
      }),
    ),
  );
  const user = renderApp("/");
  await user.click(await screen.findByRole("button", { name: "Next" }));
  expect(
    await screen.findByText("Showing 1 of 11 articles"),
  ).toBeInTheDocument();

  await openFromMenu(user, "My Articles");
  await deleteFirst(user);
  await openHome(user);

  expect(
    await screen.findByText("Showing 10 of 10 articles"),
  ).toBeInTheDocument();
});
