import { useEffect, useState } from "react";
import MarkdownDisplay from "../components/article/MarkdownDisplay";
import ArticleMetadata from "../components/article/ArticleMetadata";
import AuthorCard from "../components/article/AuthorCard";
import RelatedArticles from "../components/article/RelatedArticles";
import { PageSpinner } from "../components/ui/spinner";
import { useArticles } from "../hooks/useArticles";
import { useParams } from "react-router-dom";

function Post() {
  const { slug } = useParams();

  // The key starts every article afresh, so a late response for the previous
  // one has nowhere to go
  return <ArticlePage key={slug} slug={slug} />;
}

function ArticlePage({ slug }) {
  const { getArticleBySlug } = useArticles();
  const [article, setArticle] = useState(null);

  useEffect(() => {
    getArticleBySlug(slug).then(setArticle);
  }, [slug, getArticleBySlug]);

  if (!article) return <PageSpinner message="Loading article..." />;

  return (
    <main className=" pt-8 pb-6 lg:pt-16 lg:pb-24 p-5 sm:p-16 antialiased overflow-y-auto">
      <div className="mx-auto sm:max-w-2xl w-full">
        {/* Article Content */}
        <MarkdownDisplay markdown={article.markdown} />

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

export default Post;
