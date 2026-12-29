import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useArticles } from "../hooks/useArticles";
import { Button } from "../components/ui/button";
import StatusBadge from "../components/article/StatusBadge";
import SubmitReviewButton from "../components/article/SubmitReviewButton";
import { Pen, Trash2, FileText, AlertCircle, Undo2 } from "lucide-react";
import { toast } from "sonner";
import ConfirmActionDialog from "../components/article/ConfirmActionDialog";
import { useAuth } from "../hooks/useAuth";
import { familyClasses, familyOf } from "../lib/families";

const CHANGES_LABELS = {
  pending: "Changes waiting for review",
  rejected: "Changes rejected",
};

/** Why an admin rejected an article, or changes to a published one */
function ReviewerFeedback({ reason }) {
  return (
    <div className="border-2 border-foreground bg-food p-3 text-food-foreground">
      <div className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold">Feedback from reviewer:</p>
          <p className="mt-1 text-sm">
            {reason}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function MyArticles() {
  const { user } = useAuth();
  // The API lets only admins delete a published article
  const canDelete = (article) =>
    user?.role === "admin" || article.status !== "approved";
  const { getMyArticles, deleteArticle, withdrawChanges, setSlugs } =
    useArticles();
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const fetchArticles = async () => {
    setLoading(true);
    try {
      const data = await getMyArticles();
      setArticles(data);
    } catch (error) {
      console.error("Failed to fetch articles:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  const handleDelete = async ({ _id, slug }) => {
    try {
      await deleteArticle(_id);
      setSlugs((current) => current.filter((known) => known !== slug));
      setArticles((current) => current.filter((article) => article._id !== _id));
      // Refresh the list
      fetchArticles();
    } catch {
      // The HTTP client already showed why. The article stays in the list.
    }
  };

  const handleWithdraw = async ({ _id }) => {
    try {
      await withdrawChanges(_id);
      toast.success("Changes withdrawn. The original is still online.");
      setArticles((current) =>
        current.map((article) =>
          article._id === _id
            ? { ...article, pendingChanges: undefined }
            : article,
        ),
      );
    } catch (error) {
      // The HTTP client already showed why. If the API refused because the
      // changes were reviewed or the article is gone, the list is outdated.
      if ([400, 404].includes(error.response?.status)) fetchArticles();
    }
  };

  // Each count is also a filter. "Needs changes" covers rejected articles and
  // rejected changes to published ones.
  const needsChanges = (article) =>
    article.status === "rejected" || article.pendingChanges?.status === "rejected";
  const inReview = (article) =>
    article.status === "pending" || article.pendingChanges?.status === "pending";
  const filterTabs = [
    { value: "all", label: "All", test: () => true },
    {
      value: "approved",
      label: "Live",
      test: (article) => article.status === "approved",
      className: "bg-primary text-primary-foreground",
    },
    {
      value: "pending",
      label: "In review",
      test: inReview,
      className: "bg-work text-work-foreground",
    },
    {
      value: "draft",
      label: "Drafts",
      test: (article) => article.status === "draft",
      className: "bg-card text-foreground",
    },
    {
      value: "rejected",
      label: "Needs changes",
      test: needsChanges,
      className: "bg-food text-food-foreground",
    },
  ];
  const activeTab = filterTabs.find((tab) => tab.value === filter);
  const shownArticles = articles.filter(activeTab.test);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <div className="flex min-h-[400px] items-center justify-center">
          <p className="text-muted-foreground">Loading your articles...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-8 sm:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="poster-title text-4xl sm:text-5xl">My Articles</h1>
          <p className="mt-2 text-muted-foreground">
            What you've written, and what each article needs next
          </p>
        </div>
        <Button asChild>
          <Link to="/articles/new">
            <FileText className="h-4 w-4" />
            New Article
          </Link>
        </Button>
      </div>

      {/* Counts, which filter the list */}
      <div
        role="group"
        aria-label="Show"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {filterTabs.slice(1).map((tab) => {
          const pressed = filter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={pressed}
              onClick={() => setFilter(pressed ? "all" : tab.value)}
              className={`flex flex-col items-start gap-1 border-2 border-foreground p-4 text-left outline-none transition-transform focus-visible:ring-[3px] focus-visible:ring-ring/50 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${tab.className} ${pressed ? "shadow-[0_4px_0_0_var(--foreground)]" : ""}`}
            >
              <span className="poster-title text-4xl" aria-hidden="true">
                {articles.filter(tab.test).length}
              </span>
              <span className="text-sm font-semibold">
                {tab.label}
                <span className="sr-only">
                  : {articles.filter(tab.test).length}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {filter !== "all" && (
        <Button
          variant="link"
          className="-mt-3 w-fit px-0 text-foreground"
          onClick={() => setFilter("all")}
        >
          Show all {articles.length} articles
        </Button>
      )}

      {/* Articles List */}
      {shownArticles.length === 0 ? (
        <div className="flex flex-col items-center gap-3 border-2 border-foreground bg-card py-12 text-center dark:border-border">
          <h3 className="poster-title text-2xl">No articles found</h3>
          <p className="text-muted-foreground">
            {filter === "all"
              ? "You haven't created any articles yet."
              : `None of your articles are in "${activeTab.label}".`}
          </p>
          {filter === "all" && (
            <Button asChild>
              <Link to="/articles/new">Create Your First Article</Link>
            </Button>
          )}
        </div>
      ) : (
        <ul className="flex flex-col border-t-2 border-foreground dark:border-border">
          {shownArticles.map((article) => (
            <li
              key={article._id}
              className="flex gap-4 border-b-2 border-foreground py-4 dark:border-border"
            >
              <span
                aria-hidden="true"
                className={`w-3 shrink-0 self-stretch ${familyClasses(familyOf(article.tags))} ${familyOf(article.tags) ? "" : "border-2 border-foreground"}`}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-extrabold tracking-tight break-words">
                    {article.title}
                  </h2>
                  <StatusBadge status={article.status} />
                  {article.pendingChanges && (
                    <StatusBadge
                      status={article.pendingChanges.status}
                      label={CHANGES_LABELS[article.pendingChanges.status]}
                    />
                  )}
                </div>
                {article.description && (
                  <p className="text-sm text-muted-foreground">
                    {article.description}
                  </p>
                )}
                <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span>
                    Created: {new Date(article.createdAt).toLocaleDateString()}
                  </span>
                  {article.submittedAt && (
                    <span>
                      Submitted:{" "}
                      {new Date(article.submittedAt).toLocaleDateString()}
                    </span>
                  )}
                  {article.reviewedAt && (
                    <span>
                      Reviewed:{" "}
                      {new Date(article.reviewedAt).toLocaleDateString()}
                      {article.reviewedBy?.name &&
                        ` by ${article.reviewedBy.name}`}
                    </span>
                  )}
                </p>

                {/* Rejection Reason */}
                {article.status === "rejected" && article.rejectionReason && (
                  <ReviewerFeedback reason={article.rejectionReason} />
                )}
                {article.pendingChanges?.status === "rejected" && (
                  <ReviewerFeedback
                    reason={article.pendingChanges.rejectionReason}
                  />
                )}

                {/* Actions. The step the article needs next comes first. */}
                <div className="flex flex-wrap gap-2">
                  {/* Submit for Review Button */}
                  {(article.status === "draft" ||
                    article.status === "rejected") && (
                    <SubmitReviewButton
                      articleId={article._id}
                      status={article.status}
                      onSuccess={fetchArticles}
                    />
                  )}

                  {/* Edit Button */}
                  {article.status !== "pending" && (
                    <Button
                      asChild
                      variant={needsChanges(article) ? "default" : "outline"}
                      size="sm"
                    >
                      <Link to={`/articles/edit/${article._id}`}>
                        <Pen className="h-4 w-4" />
                        Edit
                      </Link>
                    </Button>
                  )}

                  {/* View Button. Only the author and admins can open an
                      article that isn't published. */}
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/articles/${article.slug}`}>
                      <FileText className="h-4 w-4" />
                      View
                    </Link>
                  </Button>

                  {/* Withdraw Button */}
                  {article.pendingChanges?.status === "pending" && (
                    <ConfirmActionDialog
                      onConfirm={() => handleWithdraw(article)}
                      title="Withdraw Changes"
                      description="Are you sure you want to withdraw your changes? They will be discarded, and the original stays online. This action cannot be undone."
                      action="Withdraw"
                    >
                      <Button variant="outline" size="sm">
                        <Undo2 className="h-4 w-4" />
                        Withdraw changes
                      </Button>
                    </ConfirmActionDialog>
                  )}

                  {/* Delete Button, before approval for authors */}
                  {canDelete(article) && (
                    <ConfirmActionDialog
                      onConfirm={() => handleDelete(article)}
                      title="Delete Article"
                      description="Are you sure you want to delete this article? This action cannot be undone."
                      action="Delete"
                    >
                      <Button variant="ghost" size="sm" className="text-destructive">
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </Button>
                    </ConfirmActionDialog>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
