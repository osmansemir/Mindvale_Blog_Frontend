import { Check } from "lucide-react";
import { FieldError } from "@/components/ui/field";
import METags from "@/components/markdownEditor/METags";
import { useMarkdownEditor } from "@/hooks/useMarkdownEditor";
import { familyOf } from "@/lib/families";
import {
  LANGUAGES,
  readingMinutes,
  reviewChecks,
  wordCount,
} from "@/lib/editorChecks";
import { cn } from "@/lib/utils";

/** Tags, language and what's still missing before review */
function DetailsPanel({ className }) {
  const { register, watch, errors } = useMarkdownEditor();
  const [title, description, tags, markdown] = watch([
    "title",
    "description",
    "tags",
    "markdown",
  ]);
  const checks = reviewChecks({ title, description, tags, markdown });
  const family = familyOf(tags);
  const words = wordCount(markdown);

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold">Tags</h2>
        <METags />
        <p className="text-sm text-muted-foreground">
          Colour:{" "}
          {family ? family.label : "Plain, as no tag has a topic colour"}
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <label htmlFor="language" className="text-sm font-semibold">
          Language
        </label>
        <select
          id="language"
          className="h-10 w-full rounded-full border-2 border-foreground bg-card px-4 text-sm font-semibold"
          aria-invalid={errors.language ? "true" : "false"}
          {...register("language")}
        >
          {LANGUAGES.map(({ code, label }) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
        {errors.language && <FieldError>{errors.language.message}</FieldError>}
      </section>

      <section className="flex flex-col gap-2.5">
        <h2 className="text-sm font-semibold">Ready for review</h2>
        <ul className="flex flex-col gap-2.5">
          {checks.map(({ id, label, done }) => (
            <li key={id} className="flex items-center gap-2 text-sm">
              <span
                className={cn(
                  "inline-flex size-[18px] shrink-0 items-center justify-center rounded-full border-2 border-foreground",
                  done && "bg-places text-places-foreground",
                )}
                aria-hidden="true"
              >
                {done && <Check className="size-3" strokeWidth={3} />}
              </span>
              {label}
              <span className="sr-only">
                {done ? ", done" : ", still to do"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-auto text-sm text-muted-foreground">
        {words === 1 ? "1 word" : `${words} words`}, about{" "}
        {readingMinutes(markdown)} min read
      </p>
    </div>
  );
}

export default DetailsPanel;
