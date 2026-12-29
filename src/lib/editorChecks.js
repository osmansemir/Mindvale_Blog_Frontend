/** Words in a markdown text */
export function wordCount(markdown = "") {
  return markdown.trim().split(/\s+/).filter(Boolean).length;
}

/** Minutes to read, counted like the API does (200 words a minute) */
export function readingMinutes(markdown = "") {
  return Math.max(1, Math.ceil(wordCount(markdown) / 200));
}

/**
 * What an article needs before it can be saved or reviewed, in the order the
 * editor shows it. The limits match the editor's form rules.
 */
export function reviewChecks({
  title = "",
  description = "",
  tags = [],
  markdown = "",
}) {
  return [
    {
      id: "title",
      label: "Title of 3 characters or more",
      done: title.trim().length >= 3,
    },
    {
      id: "description",
      label: "Description of 10 characters or more",
      done: description.trim().length >= 10,
    },
    { id: "tags", label: "At least one tag", done: tags.length > 0 },
    {
      id: "markdown",
      label: "Text of 20 characters or more",
      done: markdown.length >= 20,
    },
  ];
}

/** Languages articles are written in; the code is what the API stores */
export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "ar", label: "العربية (Arabic)" },
  { code: "de", label: "Deutsch (German)" },
  { code: "es", label: "Español (Spanish)" },
  { code: "fr", label: "Français (French)" },
  { code: "pt", label: "Português (Portuguese)" },
  { code: "tr", label: "Türkçe (Turkish)" },
];

const RTL = new Set(["ar", "fa", "he", "ur"]);
export const isRightToLeft = (code) => RTL.has(code);

/** Where the article stands, in a few words */
export function articleState(article) {
  if (!article) return "New article";
  switch (article.status) {
    case "draft":
      return "Draft";
    case "rejected":
      return "Changes requested";
    case "pending":
      return "Waiting for review";
    case "approved":
      return article.pendingChanges
        ? "Published, your changes wait for review"
        : "Published, changes go to review";
    default:
      return "";
  }
}

/** Only drafts and articles sent back can be sent for review from here */
export const canSendForReview = (article) =>
  !article || ["draft", "rejected"].includes(article.status);
