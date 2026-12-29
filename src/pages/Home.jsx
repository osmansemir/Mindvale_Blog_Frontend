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

      {/* Search, sort and the advanced filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <SearchBar />
        <div className="flex gap-2">
          <SortDropdown />
          <FilterPanel />
        </div>
      </div>

      {/* Topic families and every tag */}
      <TagFilter />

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
