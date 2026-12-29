import { Badge } from "../ui/badge";
import MarkdownDisplay from "../article/MarkdownDisplay";

/** Every field an author can change, in the order they are compared */
const FIELDS = [
  { name: "title", label: "Title" },
  { name: "slug", label: "Address", render: (slug) => `/articles/${slug}` },
  { name: "description", label: "Description" },
  { name: "tags", label: "Tags", render: (tags) => <TagList tags={tags} /> },
  { name: "language", label: "Language" },
  {
    name: "featured",
    label: "Featured",
    render: (featured) => (featured ? "Yes" : "No"),
  },
  {
    name: "markdown",
    label: "Text",
    render: (markdown, { language }) => (
      <MarkdownDisplay markdown={markdown} language={language} />
    ),
  },
];

/**
 * ChangesView - Current and proposed values of the fields that an author
 * changed in a published article
 *
 * @param {Object} props
 * @param {Object} props.article - The published article with its `pendingChanges`
 */
export default function ChangesView({ article }) {
  const { changes } = article.pendingChanges;
  const proposed = { ...article, ...changes };

  return (
    <>
      <header className="space-y-3">
        <h1 className="poster-title text-4xl break-words">
          Changes to "{article.title}"
        </h1>
        <p className="text-sm text-muted-foreground break-words">
          By {article.author.name}
        </p>
        <p className="text-muted-foreground">
          This article is already published. Your decision is only about the
          changes below, and the article stays online either way.
        </p>
      </header>
      {FIELDS.filter(({ name }) => name in changes).map((field) => (
        <section
          key={field.name}
          aria-labelledby={`change-${field.name}`}
          className="border-t pt-6 space-y-3"
        >
          <h2 id={`change-${field.name}`} className="text-xl font-semibold">
            {field.label}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Version label="Current" field={field} values={article} />
            <Version label="Proposed" field={field} values={proposed} />
          </div>
        </section>
      ))}
    </>
  );
}

/** One version of a field, readable next to or above the other one */
function Version({ label, field: { name, render }, values }) {
  const value = values[name];

  return (
    <div
      role="group"
      aria-label={label}
      className="min-w-0 rounded-md border p-4 space-y-2 break-words"
    >
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <div>{(render ? render(value, values) : value) ?? "None"}</div>
    </div>
  );
}

function TagList({ tags }) {
  if (tags.length === 0) return "None";
  return (
    <div className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <Badge key={tag} variant="outline">
          {tag}
        </Badge>
      ))}
    </div>
  );
}
