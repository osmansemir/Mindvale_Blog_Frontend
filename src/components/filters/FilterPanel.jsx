import { useEffect } from "react";
import { Filter, X, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useArticles } from "@/hooks/useArticles";
import { useAuth } from "@/hooks/useAuth";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { DatePicker } from "@/components/ui/DatePicker";

/**
 * FilterPanel - Advanced filtering options for articles
 * Supports: featured, author, date range, status (admin only)
 */
export default function FilterPanel() {
  const { user } = useAuth();

  const {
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
  } = useArticles();

  const hasActiveFilters =
    featuredOnly ||
    authorFilter ||
    startDate ||
    endDate ||
    statusFilter !== "all";

  const handleClearAll = () => {
    clearAllFilters();
  };

  return (
    <div className="relative flex h-10 flex-1 items-center gap-1 rounded-full border-2 border-foreground bg-card text-sm font-semibold sm:w-36 sm:flex-none dark:border-border">
      {/* Filter panel trigger */}
      <Popover>
        <PopoverTrigger className="flex h-full w-full items-center justify-between gap-2 rounded-full px-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <Filter className="size-4" aria-hidden="true" />
          <span className="flex-grow text-left">Filters</span>
          <ChevronDown className="size-4" aria-hidden="true" />
        </PopoverTrigger>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleClearAll}
            aria-label="Clear all filters"
            className="mr-0.5"
          >
            <X className="size-4" />
          </Button>
        )}
        <PopoverContent align="end" className="flex w-72 flex-col gap-4 sm:w-80">
          <LoadAuthors load={loadAuthors} />
          {/* Featured Filter */}
          <div className="flex gap-2">
            <Checkbox
              id="featured"
              checked={featuredOnly}
              onCheckedChange={(checked) => setFeaturedOnly(checked)}
            />
            <Label
              htmlFor="featured"
              className="text-sm font-medium cursor-pointer"
            >
              Show only featured articles
            </Label>
          </div>
          <Separator />
          {/* Author Filter: the API takes an author's id */}
          <div className="space-y-2">
            <Label htmlFor="author">Author</Label>
            <Select
              value={authorFilter || "all"}
              onValueChange={(value) =>
                setAuthorFilter(value === "all" ? "" : value)
              }
            >
              <SelectTrigger id="author" className="h-8 w-full">
                <SelectValue placeholder="All authors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All authors</SelectItem>
                {authors.map((author) => (
                  <SelectItem key={author._id} value={author._id}>
                    {author.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Separator />
          {/* Date Filter */}
          <div className="space-y-2">
            <Label htmlFor="Date" className="text-sm font-medium">
              Date
            </Label>
            <DatePicker
              setStartDate={setStartDate}
              setEndDate={setEndDate}
              range={{ from: startDate, to: endDate }}
              id="date"
              value={startDate}
            />
          </div>
          {/* Status Filter */}
          {user && user.role === "admin" && (
            <>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="status" className="text-sm font-medium">
                  Status
                </Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger id="status" className="h-8">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="pending">Pending Review</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
          <Separator />
          <Button disabled={!hasActiveFilters} onClick={handleClearAll}>
            Clear All
          </Button>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/** Loads the author filter's choices when the panel opens */
function LoadAuthors({ load }) {
  useEffect(() => {
    load();
  }, [load]);
  return null;
}
