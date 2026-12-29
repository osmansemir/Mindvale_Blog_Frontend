import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  FAMILIES,
  familyClasses,
  familyOfTag,
  familyTags,
} from "@/lib/families";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../ui/sheet";
import { useArticles } from "../../hooks/useArticles";

const sameTags = (a, b) =>
  a.length === b.length && a.every((tag) => b.includes(tag));

/**
 * TagFilter - The four topic families, and every tag behind "All tags"
 *
 * A family button selects all of its tags. On a phone the row scrolls
 * sideways, so the articles start right below it.
 */
export default function TagFilter() {
  const { selectedTags, setSelectedTags, allTags } = useArticles();

  const families = useMemo(
    () =>
      FAMILIES.map((family) => ({
        ...family,
        present: familyTags(family, allTags),
      })).filter((family) => family.present.length > 0),
    [allTags],
  );

  const activeFamily = families.find((family) =>
    sameTags(family.present, selectedTags),
  );
  // Tags picked one by one, shown as chips that can be removed
  const pickedTags = activeFamily ? [] : selectedTags;

  const removeTag = (tag) =>
    setSelectedTags(selectedTags.filter((t) => t !== tag));

  return (
    <div className="flex flex-col gap-3">
      <div
        role="group"
        aria-label="Topics"
        className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [scrollbar-width:none]"
      >
        <FamilyButton
          pressed={selectedTags.length === 0}
          onClick={() => setSelectedTags([])}
          className="bg-primary text-primary-foreground"
        >
          Everything
        </FamilyButton>
        {families.map((family) => (
          <FamilyButton
            key={family.id}
            pressed={activeFamily?.id === family.id}
            onClick={() => setSelectedTags(family.present)}
            className={familyClasses(family)}
          >
            {family.label}
          </FamilyButton>
        ))}
        {allTags.length > 0 && <AllTagsSheet />}
      </div>

      {pickedTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {pickedTags.map((tag) => (
            <Button
              key={tag}
              variant="outline"
              size="sm"
              onClick={() => removeTag(tag)}
              aria-label={`Remove ${tag}`}
            >
              {tag}
              <X />
            </Button>
          ))}
          <Button
            variant="link"
            size="sm"
            className="text-foreground"
            onClick={() => setSelectedTags([])}
          >
            Clear all
          </Button>
        </div>
      )}
    </div>
  );
}

function FamilyButton({ pressed, className, children, ...props }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        "inline-flex h-10 shrink-0 items-center rounded-full border-2 px-4 text-sm font-semibold whitespace-nowrap transition-transform outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        pressed
          ? cn(className, "border-foreground shadow-[0_3px_0_0_var(--foreground)]")
          : "border-foreground bg-card text-foreground dark:border-border",
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/** Every tag, grouped by family, with a search box for long lists */
function AllTagsSheet() {
  const { selectedTags, setSelectedTags, allTags } = useArticles();
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = allTags.filter((tag) => tag.toLowerCase().includes(needle));
    const grouped = FAMILIES.map((family) => ({
      id: family.id,
      label: family.label,
      family,
      tags: matching.filter((tag) => familyOfTag(tag) === family),
    }));
    grouped.push({
      id: "other",
      label: "Other tags",
      family: null,
      tags: matching.filter((tag) => !familyOfTag(tag)),
    });
    return grouped.filter((group) => group.tags.length > 0);
  }, [allTags, query]);

  const toggleTag = (tag) =>
    setSelectedTags(
      selectedTags.includes(tag)
        ? selectedTags.filter((t) => t !== tag)
        : [...selectedTags, tag],
    );

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="shrink-0">
          All tags
          {selectedTags.length > 0 && (
            <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">
              {selectedTags.length}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
        <SheetHeader className="gap-3 border-b-2 border-foreground p-5 dark:border-border">
          <SheetTitle className="poster-title text-3xl">All tags</SheetTitle>
          <SheetDescription>
            Pick as many as you like. Articles with any of them show up.
          </SheetDescription>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Find a tag"
              placeholder="Find a tag"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="pl-9"
            />
          </div>
        </SheetHeader>
        <div className="flex flex-col gap-6 p-5">
          {groups.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No tag matches "{query}".
            </p>
          )}
          {groups.map((group) => (
            <section key={group.id} className="flex flex-col gap-3">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-3 rounded-full border-2 border-foreground dark:border-border",
                    familyClasses(group.family),
                  )}
                />
                {group.label}
              </h3>
              <div className="flex flex-wrap gap-2">
                {group.tags.map((tag) => {
                  const selected = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleTag(tag)}
                      className={cn(
                        "inline-flex h-9 items-center gap-1 rounded-full border-2 px-3 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                        selected
                          ? "border-foreground bg-primary text-primary-foreground"
                          : "border-foreground bg-card text-foreground dark:border-border",
                      )}
                    >
                      {tag}
                      {selected && <X className="size-3.5" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
        <SheetFooter className="sticky bottom-0 border-t-2 border-foreground bg-background p-5 dark:border-border">
          <SheetClose asChild>
            <Button size="lg">Done</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
