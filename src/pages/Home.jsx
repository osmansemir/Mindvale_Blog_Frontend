import ArticleList from "../components/article/ArticleList.jsx";
import { useArticles } from "../hooks/useArticles.jsx";
import SearchBar from "../components/search/SearchBar";
import SortDropdown from "../components/sorting/SortDropdown";
import TagFilter from "../components/filters/TagFilter";
import FilterPanel from "../components/filters/FilterPanel";
import Pagination from "../components/pagination/Pagination";
import { PageSpinner } from "../components/ui/spinner";

function Home() {
  const { articles, loading, pagination } = useArticles();

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-5 pt-6 pb-16 sm:px-8 sm:pt-10 lg:px-12">
      <h1 className="sr-only">Mindvale articles</h1>

      {/* One toolbar for search, topics, sort and filters. It stays at the
          top on larger screens, where it takes little room. */}
      <div className="-mx-5 flex flex-col gap-3 bg-background px-5 py-1 sm:-mx-8 sm:px-8 md:sticky md:top-18 md:z-10 md:border-b-2 md:border-foreground md:py-3 lg:-mx-12 lg:px-12 dark:md:border-border">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <SearchBar />
          <div className="flex gap-2">
            <SortDropdown />
            <FilterPanel />
          </div>
        </div>
        <TagFilter />
      </div>

      {loading ? (
        <PageSpinner message="Loading articles..." />
      ) : (
        <>
          {pagination.totalItems > 0 && (
            <p className="text-sm text-muted-foreground">
              Showing {articles.length} of {pagination.totalItems} article
              {pagination.totalItems !== 1 ? "s" : ""}
            </p>
          )}
          <ArticleList articles={articles} />
          <Pagination />
        </>
      )}
    </main>
  );
}
export default Home;
