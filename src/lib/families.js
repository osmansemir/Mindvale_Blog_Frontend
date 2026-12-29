/**
 * Topic families: the four colours of the Poster design.
 *
 * Every tag belongs to at most one family. A family filter sends all of its
 * tags at once, and the API lists articles that have any of them. Tags that
 * fit no family still work; their articles are drawn in the plain colour.
 */
export const FAMILIES = [
  {
    id: "tech",
    label: "Tech",
    tags: [
      "accessibility",
      "backups",
      "databases",
      "devops",
      "docker",
      "frontend",
      "git",
      "homelab",
      "i18n",
      "javascript",
      "linux",
      "mobile",
      "on-call",
      "performance",
      "postgres",
      "programação",
      "spreadsheets",
      "technology",
      "ux",
      "web",
    ],
  },
  {
    id: "food",
    label: "Food and home",
    tags: [
      "baking",
      "bread",
      "cocina",
      "coffee",
      "fahrrad",
      "familia",
      "family",
      "food",
      "pazar",
      "repair",
      "reparieren",
      "second-hand",
      "yemek",
    ],
  },
  {
    id: "places",
    label: "Places and outdoors",
    tags: [
      "belo horizonte",
      "chennai",
      "correr",
      "ethiopia",
      "ghana",
      "halifax",
      "hiking",
      "ireland",
      "izmir",
      "leipzig",
      "lyon",
      "new zealand",
      "oaxaca",
      "outdoors",
      "photography",
      "swimming",
    ],
  },
  {
    id: "work",
    label: "Work and habits",
    tags: [
      "beginners",
      "books",
      "career",
      "culture",
      "ensino",
      "film",
      "habitudes",
      "hábitos",
      "language",
      "libraries",
      "mistakes",
      "small business",
      "teaching",
      "translation",
      "travail",
      "vida",
    ],
  },
];

const familyByTag = new Map(
  FAMILIES.flatMap((family) =>
    family.tags.map((tag) => [tag.toLowerCase(), family]),
  ),
);

/** The family of one tag, or null */
export function familyOfTag(tag) {
  return familyByTag.get(String(tag).toLowerCase()) ?? null;
}

/**
 * The family most of an article's tags belong to. A tie goes to the family of
 * the earliest tag, as authors tend to put the main topic first.
 */
export function familyOf(tags = []) {
  const counts = new Map();
  for (const tag of tags) {
    const family = familyOfTag(tag);
    if (family) counts.set(family, (counts.get(family) ?? 0) + 1);
  }
  let best = null;
  for (const [family, count] of counts) {
    if (!best || count > counts.get(best)) best = family;
  }
  return best;
}

/** The tags of a family that exist on the site, in the site's order */
export function familyTags(family, allTags) {
  return allTags.filter((tag) => familyOfTag(tag) === family);
}

/** Tailwind classes for a family's colour, or the plain colour */
export function familyClasses(family) {
  switch (family?.id) {
    case "tech":
      return "bg-tech text-tech-foreground";
    case "food":
      return "bg-food text-food-foreground";
    case "places":
      return "bg-places text-places-foreground";
    case "work":
      return "bg-work text-work-foreground";
    default:
      return "bg-plain text-plain-foreground";
  }
}
