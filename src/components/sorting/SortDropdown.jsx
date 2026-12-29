import { ArrowUpDown } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useArticles } from "@/hooks/useArticles";

/**
 * SortDropdown - Dropdown to sort articles
 */
export default function SortDropdown() {
  const { sortBy, sortOrder, setSortBy, setSortOrder } = useArticles();

  const sortOptions = [
    {
      value: "publishedAt-desc",
      label: "Newest First",
      sortBy: "publishedAt",
      order: "desc",
    },
    {
      value: "publishedAt-asc",
      label: "Oldest First",
      sortBy: "publishedAt",
      order: "asc",
    },
    { value: "title-asc", label: "Title A-Z", sortBy: "title", order: "asc" },
    { value: "title-desc", label: "Title Z-A", sortBy: "title", order: "desc" },
  ];

  const currentValue = `${sortBy}-${sortOrder}`;

  const handleChange = (value) => {
    const option = sortOptions.find((opt) => opt.value === value);
    if (option) {
      setSortBy(option.sortBy);
      setSortOrder(option.order);
    }
  };

  return (
    <div className="flex flex-1 items-start gap-2 sm:w-44 sm:flex-none">
      <Select value={currentValue} onValueChange={handleChange}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Sort by..." />
        </SelectTrigger>
        <SelectContent>
          {sortOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              <ArrowUpDown className="s-4 text-muted-foreground" />
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
