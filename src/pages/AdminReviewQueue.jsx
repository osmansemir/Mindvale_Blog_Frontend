import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getErrorMessage } from "../api/errorMessage";
import { useArticles } from "../hooks/useArticles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import ReviewItem from "../components/admin/ReviewItem";
import { CircleAlert, Eye, FileText, User, Calendar } from "lucide-react";

const REVIEW_TYPE_LABELS = { new: "New article", changes: "Change" };

/** Waiting changes have their own submission date */
const getSubmittedAt = (item) =>
  item.pendingChanges?.submittedAt ?? item.submittedAt;

/** Lists leave out the full text, so a change to only the text looks empty */
const hasOnlyTextChanges = (item) =>
  item.reviewType === "changes" &&
  Object.keys(item.pendingChanges.changes).length === 0;

export default function AdminReviewQueue() {
  const { getPendingArticles } = useArticles();
  const [queue, setQueue] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  // Reasons of rejections that failed because the item was outdated, by its id
  const [unsentReasons, setUnsentReasons] = useState({});
  const [searchParams, setSearchParams] = useSearchParams();
  const openId = searchParams.get("article");

  const fetchPendingArticles = async () => {
    setLoading(true);
    try {
      setQueue(await getPendingArticles());
    } catch (error) {
      setQueue(null);
      setError(error);
      console.error("Failed to fetch pending articles:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingArticles();
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground">Loading the review queue...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!queue) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <CircleAlert className="h-16 w-16 text-muted-foreground mb-4" />
            <h1 className="text-lg font-semibold mb-2">
              The review queue couldn't be loaded
            </h1>
            <p className="text-muted-foreground mb-4">
              {getErrorMessage(error)}
            </p>
            <Button onClick={fetchPendingArticles}>Try again</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { items, totalItems } = queue;
  const openItem = items.find((item) => item._id === openId);

  // Rendered only once the queue has loaded, so that the text it loads is
  // never older than the item's revision
  if (openItem) {
    return (
      <div className="mx-auto flex w-full max-w-7xl gap-8 lg:px-8">
        {/* The rest of the queue stays in view on wide screens */}
        <nav
          aria-label="Waiting for review"
          className="hidden w-72 shrink-0 border-r-2 border-foreground py-8 pr-6 lg:block dark:border-border"
        >
          <p className="poster-title mb-4 text-2xl">Waiting ({totalItems})</p>
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <li key={item._id}>
                <Link
                  to={`?article=${item._id}`}
                  aria-current={item._id === openItem._id ? "page" : undefined}
                  className={`block border-2 border-foreground p-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${item._id === openItem._id ? "bg-work text-work-foreground" : "bg-card hover:bg-accent dark:border-border"}`}
                >
                  <span className="block font-bold break-words">
                    {item.title}
                  </span>
                  <span className="text-xs">
                    {REVIEW_TYPE_LABELS[item.reviewType]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 flex-1">
          <ReviewItem
            key={openItem._id}
            item={openItem}
            unsentReason={unsentReasons[openItem._id]}
            onUnsentReason={(reason) =>
              setUnsentReasons((current) => ({
                ...current,
                [openItem._id]: reason,
              }))
            }
            onDecided={() => {
              setUnsentReasons((current) => ({
                ...current,
                [openItem._id]: undefined,
              }));
              setSearchParams({}, { replace: true });
              fetchPendingArticles();
            }}
            onReload={fetchPendingArticles}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-5 py-8 sm:px-8">
      {/* Header */}
      <div>
        <h1 className="poster-title text-4xl sm:text-5xl">Review Queue</h1>
        <p className="text-muted-foreground">
          New articles and changes to published ones ({totalItems} waiting)
        </p>
      </div>

      {openId && !openItem && (
        <p role="status" className="rounded-md border bg-muted/50 p-3 text-sm">
          {items.length < totalItems
            ? "The article you opened isn't one of the items below. It may still be waiting further back in the queue, or have been reviewed or withdrawn already."
            : "The article you opened isn't in the queue. It may have been reviewed or withdrawn already."}
        </p>
      )}

      {/* Articles List */}
      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nothing to review</h3>
            <p className="text-muted-foreground text-center">
              Everything has been reviewed. Check back later for new submissions.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((article) => (
            <Card
              key={article._id}
              role="article"
              aria-labelledby={`title-${article._id}`}
              className="gap-4"
            >
              <CardHeader>
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <CardTitle
                        id={`title-${article._id}`}
                        className="text-xl"
                      >
                        {article.title}
                      </CardTitle>
                      <Badge
                        variant="outline"
                        className={
                          article.reviewType === "new"
                            ? "bg-places text-places-foreground"
                            : "bg-work text-work-foreground"
                        }
                      >
                        {REVIEW_TYPE_LABELS[article.reviewType]}
                      </Badge>
                    </div>
                    <CardDescription className="text-base">
                      {article.description}
                    </CardDescription>
                    {hasOnlyTextChanges(article) && (
                      <p className="mt-2 text-sm font-medium">
                        Only the text changed
                      </p>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Tags */}
                  <div className="flex gap-2 flex-wrap">
                    {article.tags?.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs px-2 py-1 bg-secondary rounded-md"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Metadata */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                    {/* Author */}
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <User className="h-4 w-4" />
                      <div>
                        <p className="font-medium text-foreground">
                          {article.author?.name || "Unknown Author"}
                        </p>
                        <p className="text-xs">{article.author?.email}</p>
                      </div>
                    </div>

                    {/* Submission Date */}
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <div>
                        <p className="font-medium text-foreground">Submitted</p>
                        <p className="text-xs">
                          {getSubmittedAt(article)
                            ? new Date(getSubmittedAt(article)).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "N/A"}
                        </p>
                      </div>
                    </div>

                    {/* Created Date */}
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <FileText className="h-4 w-4" />
                      <div>
                        <p className="font-medium text-foreground">Created</p>
                        <p className="text-xs">
                          {new Date(article.createdAt).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Decisions are only offered in the opened item */}
                  <Button asChild size="sm">
                    <Link to={`?article=${article._id}`}>
                      <Eye className="mr-2 h-4 w-4" />
                      Review
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
