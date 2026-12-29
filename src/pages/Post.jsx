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
import { getErrorMessage } from "../api/errorMessage";
import { useArticles } from "../hooks/useArticles";
import { useParams } from "react-router-dom";
import NotFound from "./NotFound";
import { usePageLabel } from "../hooks/useBreadcrumb";
import { withoutRepeatedTitle } from "../lib/markdown";
import { isArticleSlug } from "../lib/slug";

/** Whether the API's answer is an article, and not one of its lists */
const isArticle = (data) =>
  data !== null &&
  typeof data === "object" &&
  !Array.isArray(data) &&
  typeof data.title === "string";

function Post() {
  const { slug } = useParams();

  // An address that can't be an article's isn't sent to the API, which would
  // refuse it (400) or answer with a list (/articles/slugs, /articles/tags)
  if (!isArticleSlug(slug)) return <NotFound />;

  // The key starts every article afresh, so a late response for the previous
  // one has nowhere to go
  return <ArticlePage key={slug} slug={slug} />;
}

function ArticlePage({ slug }) {
  const { getArticleBySlug } = useArticles();
  const [article, setArticle] = useState(null);
  const [error, setError] = useState(null);
  const [missing, setMissing] = useState(false);

  const loadArticle = useCallback(() => {
    setError(null);
    getArticleBySlug(slug).then((data) => {
      if (isArticle(data)) setArticle(data);
      else setMissing(true);
    }, setError);
  }, [slug, getArticleBySlug]);

  useEffect(loadArticle, [loadArticle]);

  // The breadcrumb and the browser tab show the real title, not the slug
  usePageLabel(article?.title);
  useEffect(() => {
    if (!article?.title) return;
    const previous = document.title;
    document.title = `${article.title} · Mindvale`;
    return () => {
      document.title = previous;
    };
  }, [article?.title]);

  // 400 means the API doesn't take the address as a slug, so no article has it
  const status = error?.response?.status;
  if (missing || status === 404 || status === 400) return <NotFound />;
  if (error) return <LoadError error={error} onRetry={loadArticle} />;
  if (!article) return <PageSpinner message="Loading article..." />;

  return (
    <main className=" pt-8 pb-6 lg:pt-16 lg:pb-24 p-5 sm:p-16 antialiased overflow-y-auto">
      <div className="mx-auto sm:max-w-2xl w-full">
        {/* Article Title */}
        <header lang={article.language} className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-foreground">
            {article.title}
          </h1>
          {article.description && (
            <p className="mt-3 text-lg text-muted-foreground">
              {article.description}
            </p>
          )}
        </header>

        {/* Article Content */}
        <MarkdownDisplay
          markdown={withoutRepeatedTitle(article.markdown, article.title)}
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
        <EmptyDescription>{getErrorMessage(error)}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={onRetry}>Try again</Button>
      </EmptyContent>
    </Empty>
  );
}

export default Post;
