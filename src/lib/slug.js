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
