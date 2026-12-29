import { Calendar, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * PublishedInfo - When an article in a list was published, and its reading time
 *
 * @param {Object} props
 * @param {Object} props.article - Article object
 */
export default function PublishedInfo({ article, className }) {
  const { publishedAt, readingMinutes } = article;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground",
        className,
      )}
    >
      <span className="flex items-center gap-1">
        <Calendar className="h-4 w-4" />
        {publishedAt ? (
          <time dateTime={publishedAt}>
            {new Date(publishedAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </time>
        ) : (
          <span>Not published</span>
        )}
      </span>
      <span className="flex items-center gap-1">
        <Clock className="h-4 w-4" />
        <span>{readingMinutes} min read</span>
      </span>
    </div>
  );
}
