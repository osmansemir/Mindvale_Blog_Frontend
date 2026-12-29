import { useCallback, useEffect, useState } from "react";
import MarkdownDisplay from "../components/article/MarkdownDisplay";
import ArticleMetadata from "../components/article/ArticleMetadata";
import AuthorCard from "../components/article/AuthorCard";
import RelatedArticles from "../components/article/RelatedArticles";
import { Button } from "../components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../components/ui/empty";
import { PageSpinner } from "../components/ui/spinner";
import { useArticles } from "../hooks/useArticles";
import { useParams } from "react-router-dom";
import NotFound from "./NotFound";

function Post() {
  const { slug } = useParams();

  // The key starts every article afresh, so a late response for the previous
  // one has nowhere to go
  return <ArticlePage key={slug} slug={slug} />;
}

function ArticlePage({ slug }) {
  const { getArticleBySlug } = useArticles();
  const [article, setArticle] = useState(null);
  const [error, setError] = useState(null);

  const loadArticle = useCallback(() => {
    setError(null);
    getArticleBySlug(slug).then(setArticle, setError);
  }, [slug, getArticleBySlug]);

  useEffect(loadArticle, [loadArticle]);

  if (error?.response?.status === 404) return <NotFound />;
  if (error) return <LoadError error={error} onRetry={loadArticle} />;
  if (!article) return <PageSpinner message="Loading article..." />;

  return (
    <main className=" pt-8 pb-6 lg:pt-16 lg:pb-24 p-5 sm:p-16 antialiased overflow-y-auto">
      <div className="mx-auto sm:max-w-2xl w-full">
        {/* Article Content */}
        <MarkdownDisplay
          markdown={article.markdown}
          language={article.language}
        />

        {/* Article Metadata */}
        <ArticleMetadata article={article} />

        {/* Author Card */}
        {article.author && <AuthorCard author={article.author} />}

        {/* Related Articles */}
        <RelatedArticles currentArticle={article} limit={4} />
      </div>
    </main>
  );
}

function LoadError({ error, onRetry }) {
  return (
    <Empty role="alert">
      <EmptyHeader>
        <EmptyTitle>The article couldn&apos;t be loaded</EmptyTitle>
        <EmptyDescription>{explainError(error)}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={onRetry}>Try again</Button>
      </EmptyContent>
    </Empty>
  );
}

function explainError({ response }) {
  if (!response) {
    return "The server can't be reached. Please check your connection.";
  }
  if (response.status >= 500 || !response.data?.message) {
    return "The server has a problem. Please try again later.";
  }
  return response.data.message;
}

export default Post;
