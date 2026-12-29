import { useCallback, useEffect, useState } from "react";
import MarkdownDisplay from "../components/article/MarkdownDisplay";
import ArticleMetadata from "../components/article/ArticleMetadata";
import AuthorCard from "../components/article/AuthorCard";
import RelatedArticles from "../components/article/RelatedArticles";
import CopyLinkButton from "../components/article/CopyLinkButton";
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
import { cn } from "@/lib/utils";
import { familyClasses, familyOf } from "@/lib/families";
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

  const family = familyOf(article.tags);
  const published = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <main className="pb-16 antialiased">
      {/* The poster: title on the colour of the article's topic family */}
      <header
        lang={article.language}
        className={cn(
          "border-b-2 border-foreground px-5 pt-8 pb-10 sm:px-8 sm:pt-12 sm:pb-14 lg:px-12 dark:border-border",
          familyClasses(family),
        )}
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-5">
          {family && (
            <p className="w-fit rounded-full border-2 border-current px-3 py-1 text-sm font-semibold">
              {family.label}
            </p>
          )}
          <h1 className="poster-title text-5xl break-words sm:text-7xl lg:text-8xl">
            {article.title}
          </h1>
          {article.description && (
            <p className="max-w-2xl text-lg leading-snug sm:text-xl">
              {article.description}
            </p>
          )}
          <p className="text-sm font-semibold lg:hidden">
            {[
              article.author?.name,
              published,
              article.readingMinutes && `${article.readingMinutes} min read`,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-x-12 px-5 pt-10 sm:px-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:px-12">
        {/* Article Content */}
        <div className="min-w-0 max-w-2xl lg:col-start-2 lg:row-start-1">
          <MarkdownDisplay
            markdown={withoutRepeatedTitle(article.markdown, article.title)}
            language={article.language}
          />
        </div>

        {/* Who wrote it, when, and the tags. Beside the text on wide
            screens, where it stays in view; after it on phones. */}
        <aside className="max-w-2xl lg:col-start-1 lg:row-start-1">
          <div className="flex flex-col gap-5 lg:sticky lg:top-24">
            {article.author && <AuthorCard author={article.author} />}
            <ArticleMetadata article={article} />
            <CopyLinkButton />
          </div>
        </aside>

        {/* Related Articles */}
        <div className="max-w-2xl lg:col-start-2">
          <RelatedArticles currentArticle={article} limit={4} />
        </div>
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
