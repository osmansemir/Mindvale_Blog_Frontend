import { FieldError } from "@/components/ui/field";
import { useMarkdownEditor } from "@/hooks/useMarkdownEditor";
import { cn } from "@/lib/utils";

/** Enter moves on to the next field, as titles have one line */
const nextOnEnter = (nextId) => (event) => {
  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
    event.preventDefault();
    document.getElementById(nextId)?.focus();
  }
};

const growing =
  "w-full resize-none overflow-hidden border-0 bg-transparent p-0 outline-none [field-sizing:content] placeholder:text-muted-foreground/70 focus-visible:ring-0";

/** The title as big as on the poster, and the description under it */
function TitleFields({ lang }) {
  const { register, errors } = useMarkdownEditor();

  return (
    <div className="flex flex-col gap-3" lang={lang} dir="auto">
      <div>
        <textarea
          id="title"
          rows={1}
          placeholder="Title"
          aria-label="Title"
          dir="auto"
          aria-invalid={errors.title ? "true" : "false"}
          onKeyDown={nextOnEnter("description")}
          className={cn(
            growing,
            "poster-title text-4xl sm:text-5xl lg:text-[54px]",
          )}
          {...register("title")}
        />
        {errors.title && <FieldError>{errors.title.message}</FieldError>}
      </div>
      <div>
        <textarea
          id="description"
          rows={1}
          placeholder="Description"
          aria-label="Description"
          dir="auto"
          aria-invalid={errors.description ? "true" : "false"}
          onKeyDown={nextOnEnter("article-text")}
          className={cn(
            growing,
            "text-lg leading-snug text-foreground/85 sm:text-xl",
          )}
          {...register("description")}
        />
        {errors.description && (
          <FieldError>{errors.description.message}</FieldError>
        )}
      </div>
    </div>
  );
}

export default TitleFields;
