import { useContext } from "react";
import { ArticleContext } from "../context/ArticleContext";

/**
 * Custom hook to access the Article context
 * @returns {Object} Article context value
 *
 * @property {Array} articles - List of all fetched articles
 * @property {boolean} loading - Whether articles are currently being fetched
 *
 * @property {Function} addArticle - Add a new article, returns it
 * @property {Function} updateArticle - Update an existing article, returns `{ status, article }` of the response
 * @property {Function} deleteArticle - Delete an article by ID
 *
 * @property {Function} getArticleBySlug - Fetch a single article by its slug, with its full text
 * @property {Function} getArticleById - Get a single article by its ID
 * @property {Function} getArticleForEditing - Get an article with its waiting changes, fails if the session expired
 * @property {Function} getArticlesByTag - Get articles that include a specific tag
 * @property {Function} getFeaturedArticles - Get all featured articles
 * @property {Function} getRelatedArticles - Fetch articles that share tags with an article
 * @property {Function} searchArticles - Search articles by keyword
 * @property {Function} getAllTags - Get all unique tags from current articles
 *
 * @property {Function} getMyArticles - Fetch articles created by the logged-in author
 * @property {Function} getUserArticles - Fetch the articles of a user by their ID
 * @property {Function} submitArticleForReview - Submit an article for review (author action)
 * @property {Function} withdrawChanges - Withdraw changes to a published article that wait for review (author action)
 * @property {Function} getPendingArticles - Fetch the review queue as `{ items, totalItems }` (admin only)
 * @property {Function} approveArticle - Approve the reviewed `revision` of an article (admin only)
 * @property {Function} rejectArticle - Reject the reviewed `revision` of an article (admin only)
 *
 * @property {string} searchQuery - Current search term
 * @property {Function} setSearchQuery - Update search term
 * @property {Array<string>} selectedTags - Currently selected tags
 * @property {Function} setSelectedTags - Update selected tags
 * @property {string} sortBy - Current field used for sorting
 * @property {Function} setSortBy - Update sorting field
 * @property {string} sortOrder - Sort order ("asc" or "desc")
 * @property {Function} setSortOrder - Update sort order
 *
 * @property {number} currentPage - Current pagination page
 * @property {Function} setCurrentPage - Set current pagination page
 * @property {number} pageSize - Number of items per page
 * @property {Function} setPageSize - Set page size
 * @property {Object} pagination - Pagination metadata
 * @property {number} pagination.currentPage - Current page index
 * @property {number} pagination.totalPages - Total number of pages
 * @property {number} pagination.totalItems - Total number of articles
 * @property {number} pagination.itemsPerPage - Number of items per page
 * @property {boolean} pagination.hasNextPage - Whether a next page exists
 * @property {boolean} pagination.hasPrevPage - Whether a previous page exists
 *
 * @property {boolean} featuredOnly - Whether to show featured articles only
 * @property {Function} setFeaturedOnly - Toggle featured filter
 * @property {string} authorFilter - ID of the author to filter by, or ""
 * @property {Function} setAuthorFilter - Set author filter
 * @property {Array<{_id: string, name: string}>} authors - Authors of published articles, by name, once loaded
 * @property {Function} loadAuthors - Load `authors`, if the list changed since they were loaded
 * @property {string} startDate - Start date filter
 * @property {Function} setStartDate - Set start date filter
 * @property {string} endDate - End date filter
 * @property {Function} setEndDate - Set end date filter
 * @property {string} statusFilter - Filter by article status ("all", "draft", "pending", etc.)
 * @property {Function} setStatusFilter - Set status filter
 *
 * @property {Function} clearAllFilters - Reset all search and filter options
 */

export function useArticles() {
  const context = useContext(ArticleContext);

  if (!context) {
    throw new Error("useArticles must be used within an ArticleProvider");
  }

  return context;
}
