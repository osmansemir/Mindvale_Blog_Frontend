import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import MarkdownDisplay from "../article/MarkdownDisplay";
import ApproveButton from "./ApproveButton";
import ChangesView from "./ChangesView";
import RejectDialog from "./RejectDialog";
import { getErrorMessage } from "../../api/errorMessage";
import { useArticles } from "../../hooks/useArticles";
import { cn } from "../../lib/utils";

/**
 * The item is no longer what was read: 409 if it was edited, 400 if nothing is
 * waiting any more, and 404 if it was deleted
 */
const OUTDATED_STATUSES = [400, 404, 409];

/**
 * ReviewItem - An opened item of the review queue, with its full text and the
 * decision about it (Admin only)
 *
 * @param {Object} props
 * @param {Object} props.item - Item of the loaded queue. Its `revision` goes with the decision.
 * @param {string} props.unsentReason - Reason of a rejection that failed because the item was outdated
 * @param {Function} props.onUnsentReason - Callback with such a reason, to keep it while the item reloads
 * @param {Function} props.onDecided - Callback after approving or rejecting
 * @param {Function} props.onReload - Loads the queue again, and then this item
 */
export default function ReviewItem({
  item,
  unsentReason,
  onUnsentReason,
  onDecided,
  onReload,
}) {
  const { getArticleById } = useArticles();
  const [article, setArticle] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const isChange = item.reviewType === "changes";

  useEffect(() => {
    let isCurrent = true;
    getArticleById(item._id).then(
      (loaded) => {
        if (!isCurrent) return;
        // Withdrawn or reviewed since the queue loaded
        if (isChange && loaded.pendingChanges?.status !== "pending") onReload();
        else setArticle(loaded);
      },
      (error) => isCurrent && setLoadError(error),
    );
    return () => {
      isCurrent = false;
    };
  }, [item._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const decision = {
    articleId: item._id,
    articleTitle: article?.title,
    revision: item.revision,
    isChange,
    onSuccess: onDecided,
    onError: (error, reason) => {
      if (!OUTDATED_STATUSES.includes(error.response?.status)) return;
      if (reason) onUnsentReason(reason);
      onReload();
    },
  };

  return (
    <div
      className={cn(
        "mx-auto w-full space-y-6 px-4 pt-8",
        isChange ? "max-w-6xl" : "max-w-4xl",
      )}
    >
      <Button asChild variant="ghost" size="sm">
        <Link to="/admin/review-queue">
          <ArrowLeft className="h-4 w-4" />
          Back to the queue
        </Link>
      </Button>

      {loadError && (
        <div className="py-12 text-center space-y-4">
          <p>The article couldn't be loaded.</p>
          <p className="text-muted-foreground">{getErrorMessage(loadError)}</p>
          <Button onClick={onReload}>Try again</Button>
        </div>
      )}

      {!article && !loadError && (
        <p role="status" className="py-12 text-center text-muted-foreground">
          Loading the article...
        </p>
      )}

      {article && (
        <>
          {isChange ? (
            <ChangesView article={article} />
          ) : (
            <NewArticleView article={article} />
          )}

          {/* The decision stays at the bottom of the screen while reading */}
          <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap gap-2 border-t-2 border-foreground bg-background px-4 py-4 dark:border-border">
            <ApproveButton {...decision} />
            <RejectDialog {...decision} initialReason={unsentReason} />
          </div>
        </>
      )}
    </div>
  );
}

/** Everything that goes online when a new article is approved */
function NewArticleView({ article }) {
  return (
    <>
      <header className="space-y-3">
        <h1 className="poster-title text-4xl break-words">{article.title}</h1>
        <p className="text-muted-foreground">{article.description}</p>
        <p className="text-sm text-muted-foreground break-words">
          By {article.author.name} · /articles/{article.slug} · Language:{" "}
          {article.language}
        </p>
        <div className="flex flex-wrap gap-2">
          {article.tags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>
      </header>
      <div className="border-t pt-6">
        <MarkdownDisplay
          markdown={article.markdown}
          language={article.language}
        />
      </div>
    </>
  );
}
