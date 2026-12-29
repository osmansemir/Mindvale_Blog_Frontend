import { createContext, useCallback, useState, useEffect } from "react";
import { endOfDay, startOfDay } from "date-fns";
import api from "../api/axios";

// The most articles the API returns at once
const MAX_LIMIT = 100;

// eslint-disable-next-line
export const ArticleContext = createContext();

export function ArticleProvider({ children }) {
  const [articles, setArticles] = useState([]);
  const [slugs, setSlugs] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [loading, setLoading] = useState(true);
  // Raised by every action that can change which articles are listed, or their
  // slugs
  const [listVersion, setListVersion] = useState(0);
  const reloadArticles = () => setListVersion((version) => version + 1);

  // Search, filter, and pagination state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [sortBy, setSortBy] = useState("publishedAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 10,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Advanced filters
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [authorFilter, setAuthorFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  // Everyone with a published article, as `{ _id, name }`, for the author
  // filter. The API filters by an author's id, not by their name.
  const [authors, setAuthors] = useState([]);

  // A changed search or filter has other pages, so start from the first one.
  // Done while rendering, so that the old page is never requested.
  const filterKey = JSON.stringify([
    searchQuery,
    selectedTags,
    featuredOnly,
    authorFilter,
    startDate,
    endDate,
    statusFilter,
  ]);
  const [pagedFilterKey, setPagedFilterKey] = useState(filterKey);
  if (pagedFilterKey !== filterKey) {
    setPagedFilterKey(filterKey);
    setCurrentPage(1);
  }

  // Only approved articles have a publish date to sort by
  const showsUnpublished = !["all", "approved"].includes(statusFilter);
  const apiSortBy =
    sortBy === "publishedAt" && showsUnpublished ? "createdAt" : sortBy;

  // 🧠 Fetch all articles from the backend with filters. An answer that comes
  // after `request` was replaced by a newer one is ignored.
  const fetchArticles = async (request) => {
    setLoading(true);
    try {
      // Build query params
      const params = new URLSearchParams();
      if (searchQuery) params.append("search", searchQuery);
      if (selectedTags.length > 0)
        params.append("tags", selectedTags.join(","));
      if (sortBy) params.append("sortBy", apiSortBy);
      if (sortOrder) params.append("order", sortOrder);
      params.append("page", currentPage.toString());
      params.append("limit", pageSize.toString());

      // Advanced filters
      if (featuredOnly) params.append("featured", "true");
      if (authorFilter) params.append("author", authorFilter);
      // Whole days in the reader's time zone, as the API wants valid dates
      if (startDate) {
        params.append("startDate", startOfDay(startDate).toISOString());
      }
      if (endDate) params.append("endDate", endOfDay(endDate).toISOString());
      if (statusFilter && statusFilter !== "all")
        params.append("status", statusFilter);

      const res = await api.get(`/articles?${params.toString()}`);
      if (!request.isCurrent) return;

      // Backend returns { data: [...], pagination: {...} }
      const articlesData = res.data.data || res.data;
      setArticles(Array.isArray(articlesData) ? articlesData : []);

      // Update pagination if available
      if (res.data.pagination) {
        const { totalPages } = res.data.pagination;
        setPagination(res.data.pagination);
        // Deleting can empty the last page
        if (totalPages > 0 && currentPage > totalPages) {
          setCurrentPage(totalPages);
        }
      }
    } catch (error) {
      console.error("Failed to fetch articles:", error);
      if (request.isCurrent) setArticles([]); // Set empty array on error
    } finally {
      if (request.isCurrent) setLoading(false);
    }
  };

  useEffect(() => {
    const request = { isCurrent: true };
    fetchArticles(request);
    return () => {
      request.isCurrent = false;
    };
  }, [
    searchQuery,
    selectedTags,
    sortBy,
    sortOrder,
    currentPage,
    pageSize,
    featuredOnly,
    authorFilter,
    startDate,
    endDate,
    statusFilter,
    listVersion,
  ]);

  // 👤 Collect the authors of published articles, a page of the most articles
  // the API returns at a time. Only done once the author filter is opened, and
  // again after the list changed.
  const [authorsVersion, setAuthorsVersion] = useState(null);
  const loadAuthors = useCallback(async () => {
    if (authorsVersion === listVersion) return;
    setAuthorsVersion(listVersion);
    const byId = new Map();
    try {
      for (let page = 1; ; page++) {
        const res = await api.get(`/articles?page=${page}&limit=${MAX_LIMIT}`);
        const items = res.data.data || res.data;
        for (const { author } of Array.isArray(items) ? items : []) {
          if (author?._id && author.name) byId.set(author._id, author.name);
        }
        if (!res.data.pagination?.hasNextPage) break;
      }
    } catch (error) {
      console.error("Failed to load authors:", error);
      setAuthorsVersion(null); // Try again when the filter opens next
    }
    setAuthors(
      [...byId]
        .map(([_id, name]) => ({ _id, name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    );
  }, [authorsVersion, listVersion]);

  // ➕ Add a new article. It is a draft, so it doesn't join the public list.
  const addArticle = async (newArticle) => {
    try {
      const res = await api.post("/articles", newArticle);
      return res.data;
    } catch (error) {
      console.error("Failed to add article:", error);
      throw error;
    }
  };

  // 🔄 Update existing article
  // The status tells the results apart: 200 is saved, 202 waits for review
  const updateArticle = async (id, updatedData) => {
    try {
      const res = await api.put(`/articles/${id}`, updatedData);
      reloadArticles();
      return { status: res.status, article: res.data };
    } catch (error) {
      console.error("Failed to update article:", error);
      throw error;
    }
  };

  // ❌ Delete article
  const deleteArticle = async (id) => {
    try {
      await api.delete(`/articles/${id}`);
      reloadArticles();
    } catch (error) {
      console.error("Failed to delete article:", error);
      throw error;
    }
  };

  // 🔍 Get single article by slug, with its full text. The caller shows errors.
  const getArticleBySlug = useCallback(async (slug) => {
    const res = await api.get(`/articles/${encodeURIComponent(slug)}`, {
      skipErrorToast: true,
    });
    return res.data;
  }, []);

  // 🔍 Get single article by id. The caller shows errors.
  const getArticleById = async (id) => {
    try {
      const res = await api.get(`/articles/by-id/${id}`, {
        skipErrorToast: true,
      });
      const data = res.data.data || res.data;
      return data;
    } catch (error) {
      console.error("Article fetch failed", error);
      throw error;
    }
  };

  // ✏️ Get an article to edit, with its waiting changes. The caller shows errors.
  const getArticleForEditing = async (id) => {
    const article = await getArticleById(id);
    // With an expired session the API answers like to a visitor and leaves out
    // the waiting changes, and saving without them would undo them. A session
    // that is valid now was so for the article too, so this check comes second.
    await api.get("/auth/me", { skipErrorToast: true });
    return article;
  };

  // 🏷 Get articles by tag
  const getArticlesByTag = (tag) =>
    articles.filter((a) =>
      a.tags.some((t) => t.toLowerCase() === tag.toLowerCase()),
    );

  // ⭐ Featured articles
  const getFeaturedArticles = () => articles.filter((a) => a.featured);

  // 🧩 Related articles, the ones with most shared tags first and the newest
  // first among equals. The caller handles errors.
  const getRelatedArticles = useCallback(async (currentArticle, limit = 4) => {
    const { _id, tags = [] } = currentArticle;
    // Without the filter, the API would return articles about anything
    if (tags.length === 0) return [];

    const res = await api.get("/articles", {
      // The API can't sort by shared tags, so rank as many as it returns at once
      params: { tags: tags.join(","), limit: MAX_LIMIT },
      skipErrorToast: true,
    });
    const countSharedTags = (article) =>
      article.tags.filter((tag) => tags.includes(tag)).length;
    return res.data.data
      .filter((article) => article._id !== _id)
      .sort((a, b) => countSharedTags(b) - countSharedTags(a))
      .slice(0, limit);
  }, []);

  // 🔎 Search
  const searchArticles = (query) => {
    const lowerQuery = query.toLowerCase();
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(lowerQuery) ||
        a.description.toLowerCase().includes(lowerQuery) ||
        a.tags.some((tag) => tag.toLowerCase().includes(lowerQuery)),
    );
  };

  // 🧹 Clear all filters
  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedTags([]);
    setFeaturedOnly(false);
    setAuthorFilter("");
    setStartDate("");
    setEndDate("");
    setStatusFilter("all");
    setCurrentPage(1);
  };

  // =============== WORKFLOW FUNCTIONS ===============

  // 📝 Get my articles (for authors), up to the API's maximum of 100
  const getMyArticles = async (status = null) => {
    try {
      const res = await api.get("/articles/my/articles", {
        params: { limit: MAX_LIMIT, ...(status && { status }) },
      });
      const articlesData = res.data.data || res.data;
      return Array.isArray(articlesData) ? articlesData : [];
    } catch (error) {
      console.error("Failed to fetch my articles:", error);
      throw error;
    }
  };

  // 👤 Get a user's articles, up to the API's maximum of 100. The caller shows
  // errors.
  const getUserArticles = async (userId) => {
    const res = await api.get(`/articles/user/${userId}`, {
      params: { limit: MAX_LIMIT },
      skipErrorToast: true,
    });
    return res.data.data;
  };

  // 📤 Submit article for review
  const submitArticleForReview = async (id) => {
    try {
      const res = await api.post(`/articles/${id}/submit`);
      reloadArticles();
      return res.data;
    } catch (error) {
      console.error("Failed to submit article:", error);
      throw error;
    }
  };

  // ↩️ Withdraw changes to a published article that wait for review
  const withdrawChanges = async (id) => {
    await api.delete(`/articles/${id}/pending-changes`);
  };

  // 📋 Get new articles and changes waiting for review (for admins). The caller
  // shows errors.
  const getPendingArticles = async () => {
    try {
      const res = await api.get("/articles/admin/pending", {
        params: { limit: MAX_LIMIT },
        skipErrorToast: true,
      });
      const { data, pagination } = res.data;
      return { items: data, totalItems: pagination.totalItems };
    } catch (error) {
      console.error("Failed to fetch pending articles:", error);
      throw error;
    }
  };

  // ✅ Approve the reviewed version of an article (admin only)
  const approveArticle = async (id, revision) => {
    try {
      const res = await api.post(`/articles/${id}/approve`, { revision });
      reloadArticles();
      return res.data;
    } catch (error) {
      console.error("Failed to approve article:", error);
      throw error;
    }
  };

  // ❌ Reject the reviewed version of an article (admin only)
  const rejectArticle = async (id, reason, revision) => {
    try {
      const res = await api.post(`/articles/${id}/reject`, {
        reason,
        revision,
      });
      reloadArticles();
      return res.data;
    } catch (error) {
      console.error("Failed to reject article:", error);
      throw error;
    }
  };

  // Fetch all slugs
  useEffect(() => {
    let isCurrent = true;
    const getSlugs = async () => {
      try {
        const res = await api.get("/articles/slugs");
        const slugs = res.data.map((slugObject) => slugObject.slug);
        if (isCurrent) setSlugs(slugs);
      } catch (error) {
        console.log("Failed to fetch slugs", error);
      }
    };
    getSlugs();
    return () => {
      isCurrent = false;
    };
  }, [listVersion]);

  // 🧾 All unique tags
  useEffect(() => {
    const getAllTags = async () => {
      try {
        const res = await api.get("/articles/tags");
        const tags = res.data;
        setAllTags(tags);
      } catch (error) {
        console.log("Failed to fetch tags", error);
      }
    };
    getAllTags();
  }, []);

  const value = {
    articles,
    loading,
    slugs,
    setSlugs,
    allTags,
    setAllTags,
    addArticle,
    updateArticle,
    deleteArticle,
    getArticleBySlug,
    getArticleById,
    getArticleForEditing,
    getArticlesByTag,
    getFeaturedArticles,
    getRelatedArticles,
    searchArticles,
    // Workflow functions
    getMyArticles,
    getUserArticles,
    submitArticleForReview,
    withdrawChanges,
    getPendingArticles,
    approveArticle,
    rejectArticle,
    // Search, filter, and pagination
    searchQuery,
    setSearchQuery,
    selectedTags,
    setSelectedTags,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    pagination,
    // Advanced filters
    featuredOnly,
    setFeaturedOnly,
    authorFilter,
    setAuthorFilter,
    authors,
    loadAuthors,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    statusFilter,
    setStatusFilter,
    clearAllFilters,
  };

  return (
    <ArticleContext.Provider value={value}>{children}</ArticleContext.Provider>
  );
}
