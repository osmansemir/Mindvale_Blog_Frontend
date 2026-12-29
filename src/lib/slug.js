const MIN_SLUG_LENGTH = 3;

/**
 * Makes a slug by the API's rule: lowercase letters and digits, separated by
 * single hyphens. Returns an empty string if the title doesn't give a valid one.
 */
export function generateSlug(title) {
  const slug = title
    .normalize("NFKD") // splits accents from their letters
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug.length >= MIN_SLUG_LENGTH ? slug : "";
}

/** Paths under /articles that the API refuses as slugs */
export const RESERVED_SLUGS = ["slugs", "tags", "by-id", "user", "my", "admin"];

/** Whether the API refuses this slug because it would hide one of its paths */
export const isReservedSlug = (slug) => RESERVED_SLUGS.includes(slug);

/** The API's slug rule: lowercase letters and digits, separated by single hyphens */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Whether an article could have this slug. Any other address can't be an
 * article: the API refuses it with 400, or answers it with one of its lists.
 */
export const isArticleSlug = (slug) =>
  typeof slug === "string" && SLUG_PATTERN.test(slug) && !isReservedSlug(slug);
