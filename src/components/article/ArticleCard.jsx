import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { familyClasses, familyOf } from "@/lib/families";
import PublishedInfo from "./PublishedInfo";

/**
 * ArticleCard - One poster in the home page's mosaic
 *
 * The tile takes the colour of the article's topic family. The title link
 * stretches over the whole tile, so the tile is one link for the keyboard
 * and screen readers, and one click target for everyone else.
 *
 * @param {Object} props
 * @param {Object} props.article - Article object
 * @param {boolean} [props.lead] - The wide poster that opens the first page
 */
function ArticleCard({ article, lead = false }) {
  const family = familyOf(article.tags);
  const HeadingTag = lead ? "h2" : "h3";

  return (
    <article
      lang={article.language}
      className={cn(
        "group relative flex min-h-56 flex-col justify-between gap-6 p-5 sm:p-6 transition-transform focus-within:-translate-y-1 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        familyClasses(family),
        !family && "border-2 border-foreground dark:border-border",
        lead && "sm:col-span-full sm:min-h-80 lg:p-10",
      )}
    >
      <p className="text-sm font-semibold">{family?.label ?? "Mindvale"}</p>

      <div className="flex flex-col gap-3">
        <HeadingTag
          className={cn(
            "poster-title break-words",
            lead
              ? "max-w-5xl text-4xl sm:text-6xl lg:text-7xl"
              : "text-2xl sm:text-[1.75rem]",
          )}
        >
          <Link
            to={`/articles/${article.slug}`}
            className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline decoration-4 underline-offset-4"
          >
            {article.title}
          </Link>
        </HeadingTag>
        {article.description && (
          <p
            className={cn(
              "max-w-prose leading-snug",
              lead ? "text-base sm:text-lg" : "line-clamp-3 text-sm",
            )}
          >
            {article.description}
          </p>
        )}
      </div>

      <PublishedInfo article={article} className="text-current opacity-90" />
    </article>
  );
}

export default ArticleCard;
