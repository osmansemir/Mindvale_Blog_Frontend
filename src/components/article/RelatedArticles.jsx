import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { useArticles } from "../../hooks/useArticles";
import { FileText } from "lucide-react";
import PublishedInfo from "./PublishedInfo";

/**
 * RelatedArticles - Display related articles based on tags
 *
 * @param {Object} props
 * @param {Object} props.currentArticle - Current article object
 * @param {number} props.limit - Maximum number of related articles to show (default: 3)
 */
export default function RelatedArticles({ currentArticle, limit = 3 }) {
  const { getRelatedArticles } = useArticles();

  const [relatedArticles, setRelatedArticles] = useState([]);

  useEffect(() => {
    let isCurrent = true;
    const show = (articles) => {
      if (isCurrent) setRelatedArticles(articles);
    };
    // The article is readable without this section, so a failure leaves it out
    getRelatedArticles(currentArticle, limit).then(show, () => show([]));
    return () => {
      isCurrent = false;
    };
  }, [currentArticle, limit, getRelatedArticles]);

  if (relatedArticles.length === 0) return null;

  return (
    <div className="mt-12">
      <h2 className="poster-title mb-6 text-3xl">Related articles</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {relatedArticles.map((article) => (
          <Card key={article._id} className="transition-transform hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
            <CardHeader>
              <CardTitle className="text-base line-clamp-2">
                <Link
                  to={`/articles/${article.slug}`}
                  className="hover:text-primary transition-colors"
                >
                  {article.title}
                </Link>
              </CardTitle>
              {article.description && (
                <CardDescription className="line-clamp-2">
                  {article.description}
                </CardDescription>
              )}
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {/* Tags */}
                {article.tags && article.tags.length > 0 && (
                  <div className="flex gap-1 flex-wrap">
                    {article.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}

                <PublishedInfo article={article} className="text-xs" />

                {/* Author */}
                {article.author && (
                  <p className="text-xs text-muted-foreground">
                    By {article.author.name || "Unknown"}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
