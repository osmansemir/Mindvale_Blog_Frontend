import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { familyClasses, familyOf } from "@/lib/families";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { useArticles } from "../hooks/useArticles";

/**
 * NotFound - A dead end that offers a way on: a search, the home page and
 * the newest articles
 */
function NotFound() {
  const { articles, setSearchQuery } = useArticles();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const search = (event) => {
    event.preventDefault();
    setSearchQuery(query.trim());
    navigate("/");
  };

  // The home page's list, newest first unless the reader sorted it otherwise
  const newest = articles.slice(0, 3);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-5 py-8 sm:px-8 sm:py-12">
      <section className="flex flex-col gap-5 border-2 border-foreground bg-work p-6 text-work-foreground sm:p-10">
        <p className="text-sm font-semibold">404 - Not Found</p>
        <h1 className="poster-title text-5xl sm:text-7xl">
          This page isn&apos;t here
        </h1>
        <p className="max-w-xl text-lg">
          The address may be wrong, or the article was moved or taken down.
        </p>
        <form
          role="search"
          onSubmit={search}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative sm:w-80">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search articles"
              placeholder="Search articles"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="rounded-full pl-9 text-foreground"
            />
          </div>
          <Button type="submit" variant="outline">
            Search
          </Button>
          <Button asChild>
            <Link to="/">Go home</Link>
          </Button>
        </form>
      </section>

      {newest.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="poster-title text-2xl">Newest articles</h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {newest.map((article) => {
              const family = familyOf(article.tags);
              return (
                <li key={article._id}>
                  <Link
                    to={`/articles/${article.slug}`}
                    className={cn(
                      "flex min-h-36 flex-col justify-between gap-4 p-5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      familyClasses(family),
                      !family && "border-2 border-foreground dark:border-border",
                    )}
                  >
                    <span className="text-sm font-semibold">
                      {family?.label ?? "Mindvale"}
                    </span>
                    <span className="poster-title text-2xl break-words">
                      {article.title}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
export default NotFound;
