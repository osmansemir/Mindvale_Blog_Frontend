/** Test data in the shapes of the real API, see its docs/frontend-guide.md */

const USER_IDS = {
  user: "507f1f77bcf86cd799439001",
  author: "507f1f77bcf86cd799439002",
  admin: "507f1f77bcf86cd799439003",
};

/** An account as `GET /auth/me` returns it */
export const makeUser = (role, overrides) => ({
  _id: USER_IDS[role],
  name: `Test ${role}`,
  email: `${role}@example.com`,
  role,
  createdAt: "2025-10-01T10:00:00.000Z",
  updatedAt: "2025-10-01T10:00:00.000Z",
  ...overrides,
});

/** An approved article as visitors get it in lists: without `markdown` */
export const makeListArticle = (overrides) => ({
  _id: "507f1f77bcf86cd799439011",
  title: "Getting Started with Node.js",
  slug: "getting-started-with-nodejs",
  description: "A comprehensive guide to Node.js",
  language: "en",
  readingMinutes: 4,
  tags: ["nodejs", "javascript"],
  featured: false,
  status: "approved",
  author: { _id: USER_IDS.author, name: "Test author", role: "author" },
  publishedAt: "2025-10-19T09:00:00.000Z",
  createdAt: "2025-10-18T10:00:00.000Z",
  updatedAt: "2025-10-19T09:00:00.000Z",
  ...overrides,
});

/** A single article, with its full text */
export const makeArticle = (overrides) =>
  makeListArticle({
    markdown: "# Getting Started\n\nNode.js runs JavaScript on the server.",
    ...overrides,
  });

/** A paginated list. By default the articles are all there is. */
export const listResponse = (
  articles,
  { page = 1, limit = 10, totalItems = articles.length } = {},
) => {
  const totalPages = Math.ceil(totalItems / limit);
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;
  return {
    data: articles,
    pagination: {
      currentPage: page,
      totalPages,
      totalItems,
      itemsPerPage: limit,
      hasNextPage,
      hasPrevPage,
      nextPage: hasNextPage ? page + 1 : null,
      prevPage: hasPrevPage ? page - 1 : null,
    },
  };
};
