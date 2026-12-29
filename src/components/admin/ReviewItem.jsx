import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import MarkdownDisplay from "../article/MarkdownDisplay";
import ApproveButton from "./ApproveButton";
import { useArticles } from "../../hooks/useArticles";

/**
 * ReviewItem - An opened item of the review queue, with its full text and the
 * decision about it (Admin only)
 *
 * @param {Object} props
 * @param {Object} props.item - Item of the loaded queue. Its `revision` goes with the decision.
 * @param {Function} props.onDecided - Callback after approving or rejecting
 */
export default function ReviewItem({ item, onDecided }) {
  const { getArticleById } = useArticles();
  const [article, setArticle] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    getArticleById(item._id).then((loaded) => {
      if (isCurrent) setArticle(loaded);
    });
    return () => {
      isCurrent = false;
    };
  }, [item._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const decision = {
    articleId: item._id,
    articleTitle: article?.title,
    revision: item.revision,
    onSuccess: onDecided,
  };

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/admin/review-queue">
          <ArrowLeft className="h-4 w-4" />
          Back to the queue
        </Link>
      </Button>

      {!article && (
        <p role="status" className="py-12 text-center text-muted-foreground">
          Loading the article...
        </p>
      )}

      {article && (
        <>
          {/* `item.reviewType` decides the view. "changes" gets its own here. */}
          <NewArticleView article={article} />

          <div className="flex flex-wrap gap-2 border-t pt-6">
            <ApproveButton {...decision} />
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
        <h1 className="text-3xl font-bold break-words">{article.title}</h1>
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
        <MarkdownDisplay markdown={article.markdown} />
      </div>
    </>
  );
}
