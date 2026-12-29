import { useEffect, useState } from "react";
import { useArticles } from "../../hooks/useArticles";
import ArticleCard from "./ArticleCard";

/**
 * RelatedArticles - Posters of articles that share tags with this one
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
    <section className="mt-14 flex flex-col gap-5">
      <h2 className="poster-title text-3xl">Related articles</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {relatedArticles.map((article) => (
          <ArticleCard key={article._id} article={article} />
        ))}
      </div>
    </section>
  );
}
