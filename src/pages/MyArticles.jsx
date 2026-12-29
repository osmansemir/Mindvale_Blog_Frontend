import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useArticles } from "../hooks/useArticles";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import StatusBadge from "../components/article/StatusBadge";
import SubmitReviewButton from "../components/article/SubmitReviewButton";
import { Pen, Trash2, FileText, AlertCircle, Undo2 } from "lucide-react";
import { toast } from "sonner";
import ConfirmActionDialog from "../components/article/ConfirmActionDialog";
import { useAuth } from "../hooks/useAuth";

const CHANGES_LABELS = {
  pending: "Changes waiting for review",
  rejected: "Changes rejected",
};

/** Why an admin rejected an article, or changes to a published one */
function ReviewerFeedback({ reason }) {
  return (
    <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
      <div className="flex gap-2 items-start">
        <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-sm text-red-900 dark:text-red-300">
            Feedback from reviewer:
          </p>
          <p className="text-sm text-red-800 dark:text-red-400 mt-1">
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
      const statusFilter = filter === "all" ? null : filter;
      const data = await getMyArticles(statusFilter);
      setArticles(data);
    } catch (error) {
      console.error("Failed to fetch articles:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, [filter]);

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

  const filterTabs = [
    { value: "all", label: "All" },
    { value: "draft", label: "Drafts" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
  ];

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground">Loading your articles...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="poster-title text-4xl sm:text-5xl">My Articles</h1>
          <p className="text-muted-foreground">
            Manage your articles and track their status
          </p>
        </div>
        <Button asChild>
          <Link to="/articles/new">
            <FileText className="mr-2 h-4 w-4" />
            New Article
          </Link>
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {filterTabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            aria-pressed={filter === tab.value}
            onClick={() => setFilter(tab.value)}
            className={`h-10 shrink-0 rounded-full border-2 border-foreground px-4 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${
              filter === tab.value
                ? "bg-primary text-primary-foreground"
                : "bg-card text-foreground hover:bg-accent dark:border-border"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Articles List */}
      {articles.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No articles found</h3>
            <p className="text-muted-foreground text-center mb-4">
              {filter === "all"
                ? "You haven't created any articles yet."
                : `You don't have any ${filter} articles.`}
            </p>
            <Button asChild>
              <Link to="/articles/new">Create Your First Article</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {articles.map((article) => (
            <Card key={article._id}>
              <CardHeader>
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <CardTitle className="text-xl">{article.title}</CardTitle>
                      <StatusBadge status={article.status} />
                      {article.pendingChanges && (
                        <StatusBadge
                          status={article.pendingChanges.status}
                          label={CHANGES_LABELS[article.pendingChanges.status]}
                        />
                      )}
                    </div>
                    <CardDescription>{article.description}</CardDescription>
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {article.tags?.map((tag) => (
                        <span
                          key={tag}
                          className="text-xs px-2 py-1 bg-secondary rounded-md"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {/* Metadata */}
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>
                      Created:{" "}
                      {new Date(article.createdAt).toLocaleDateString()}
                    </p>
                    {article.submittedAt && (
                      <p>
                        Submitted:{" "}
                        {new Date(article.submittedAt).toLocaleDateString()}
                      </p>
                    )}
                    {article.reviewedAt && (
                      <p>
                        Reviewed:{" "}
                        {new Date(article.reviewedAt).toLocaleDateString()}
                        {article.reviewedBy?.name && ` by ${article.reviewedBy.name}`}
                      </p>
                    )}
                  </div>

                  {/* Rejection Reason */}
                  {article.status === "rejected" && article.rejectionReason && (
                    <ReviewerFeedback reason={article.rejectionReason} />
                  )}
                  {article.pendingChanges?.status === "rejected" && (
                    <ReviewerFeedback
                      reason={article.pendingChanges.rejectionReason}
                    />
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 pt-2">
                    {/* View Button. Only the author and admins can open an
                        article that isn't published. */}
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/articles/${article.slug}`}>
                        <FileText className="mr-2 h-4 w-4" />
                        View
                      </Link>
                    </Button>

                    {/* Edit Button */}
                    {article.status !== "pending" && (
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/articles/edit/${article._id}`}>
                          <Pen className="mr-2 h-4 w-4" />
                          Edit
                        </Link>
                      </Button>
                    )}

                    {/* Submit for Review Button */}
                    {(article.status === "draft" ||
                      article.status === "rejected") && (
                      <SubmitReviewButton
                        articleId={article._id}
                        status={article.status}
                        onSuccess={fetchArticles}
                      />
                    )}

                    {/* Withdraw Button */}
                    {article.pendingChanges?.status === "pending" && (
                      <ConfirmActionDialog
                        onConfirm={() => handleWithdraw(article)}
                        title="Withdraw Changes"
                        description="Are you sure you want to withdraw your changes? They will be discarded, and the original stays online. This action cannot be undone."
                        action="Withdraw"
                      >
                        <Button
                          variant="outline"
                          size="sm"
                          className="cursor-pointer"
                        >
                          <Undo2 className="mr-2 h-4 w-4" />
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
                        <Button
                          variant="destructive"
                          size="sm"
                          className="cursor-pointer"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </Button>
                      </ConfirmActionDialog>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
