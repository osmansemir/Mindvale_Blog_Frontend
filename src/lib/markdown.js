/**
 * The article's text without a first heading that only repeats its title,
 * since the page shows the title above the text
 */
export const withoutRepeatedTitle = (markdown = "", title = "") => {
  const match = /^\s*#\s+(.+?)\s*#*\s*(?:\n|$)/.exec(markdown);
  const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  return match && title && same(match[1], title)
    ? markdown.slice(match[0].length)
    : markdown;
};
