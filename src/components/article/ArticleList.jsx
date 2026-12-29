import { Button } from "../ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../ui/empty";
import { useArticles } from "../../hooks/useArticles";
import ArticleCard from "./ArticleCard";

/**
 * ArticleList - The mosaic of posters, or what to do when it's empty
 */
function ArticleList({ articles }) {
  const { currentPage } = useArticles();

  if (articles.length === 0) return <NoArticles />;

  return (
    <div className="grid grid-flow-dense grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
      {articles.map((article, index) => (
        <ArticleCard
          key={article._id}
          article={article}
          lead={currentPage === 1 && index === 0}
        />
      ))}
    </div>
  );
}

/** Says why nothing is listed, and how to see more */
function NoArticles() {
  const {
    searchQuery,
    setSearchQuery,
    selectedTags,
    setSelectedTags,
    featuredOnly,
    setFeaturedOnly,
    authorFilter,
    setAuthorFilter,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    statusFilter,
    setStatusFilter,
  } = useArticles();

  const filtered =
    selectedTags.length > 0 ||
    featuredOnly ||
    authorFilter ||
    startDate ||
    endDate ||
    (statusFilter && statusFilter !== "all");

  const clearFilters = () => {
    setSelectedTags([]);
    setFeaturedOnly(false);
    setAuthorFilter("");
    setStartDate("");
    setEndDate("");
    setStatusFilter("all");
  };

  if (!searchQuery && !filtered) {
    return (
      <Empty className="rounded-none border-2 border-solid border-foreground bg-card dark:border-border">
        <EmptyHeader className="max-w-xl">
          <EmptyTitle className="poster-title text-3xl">
            No articles yet
          </EmptyTitle>
          <EmptyDescription>
            Published articles will show up here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Empty role="status" className="rounded-none bg-work text-work-foreground">
      <EmptyHeader className="max-w-xl">
        <EmptyTitle className="poster-title text-3xl sm:text-4xl">
          {searchQuery
            ? `No articles match "${searchQuery}"`
            : "No articles match these filters"}
        </EmptyTitle>
        <EmptyDescription className="text-work-foreground">
          {searchQuery && filtered
            ? "Try another word, or clear the filters to search everything."
            : searchQuery
              ? "Try another word, or a shorter one."
              : "Clear the filters to see every article."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex-row flex-wrap justify-center">
        {searchQuery && (
          <Button onClick={() => setSearchQuery("")}>Clear search</Button>
        )}
        {filtered && (
          <Button variant="outline" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </EmptyContent>
    </Empty>
  );
}

export default ArticleList;
