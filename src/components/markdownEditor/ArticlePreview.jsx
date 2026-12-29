import MarkdownDisplay from "@/components/article/MarkdownDisplay";
import { useMarkdownEditor } from "@/hooks/useMarkdownEditor";
import { familyClasses, familyOf } from "@/lib/families";
import { readingMinutes } from "@/lib/editorChecks";
import { withoutRepeatedTitle } from "@/lib/markdown";
import { cn } from "@/lib/utils";

/** The article as the article page will show it */
function ArticlePreview() {
  const { watch } = useMarkdownEditor();
  const [title, description, tags, markdown, language] = watch([
    "title",
    "description",
    "tags",
    "markdown",
    "language",
  ]);
  const family = familyOf(tags);

  return (
    <section lang={language} dir="auto" aria-label="Preview">
      <header
        className={cn(
          "-mx-5 border-y-2 border-foreground px-5 py-8 sm:mx-0 sm:border-2 sm:px-8",
          familyClasses(family),
        )}
      >
        {family && (
          <p className="mb-4 w-fit rounded-full border-2 border-current px-3 py-1 text-sm font-semibold">
            {family.label}
          </p>
        )}
        <h1 className="poster-title text-4xl break-words sm:text-6xl">
          {title || "Untitled"}
        </h1>
        {description && (
          <p className="mt-4 text-lg leading-snug sm:text-xl">{description}</p>
        )}
        <p className="mt-4 text-sm font-semibold">
          {readingMinutes(markdown)} min read
        </p>
      </header>
      <div className="pt-8">
        <MarkdownDisplay
          markdown={withoutRepeatedTitle(markdown, title)}
          language={language}
        />
      </div>
    </section>
  );
}

export default ArticlePreview;
