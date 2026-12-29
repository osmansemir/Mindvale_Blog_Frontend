import { useNavigate } from "react-router-dom";
import { useMarkdownEditor } from "@/hooks/useMarkdownEditor";
import { useArticles } from "@/hooks/useArticles";
import { useAuth } from "@/hooks/useAuth";
import { generateSlug, isReservedSlug } from "@/lib/slug";
import { toast } from "sonner";

/** Tells what a successful save did, which depends on who edited what */
function showSaveResult({ status, article }, isAdmin) {
  if (status === 202) {
    toast.success("Waiting for review. The original stays online until then.");
  } else if (article.status !== "approved") {
    toast.success("Saved");
  } else if (isAdmin) {
    toast.success("Published. Your changes are online.");
  } else {
    toast.info(
      "Nothing is waiting for review. Your text equals the published version.",
    );
  }
}

function MEForm({ children, className }) {
  const {
    handleSubmit,
    setError,
    inEditingMode,
    id,
    initialArticle,
    currentArticle,
  } = useMarkdownEditor();
  const { user } = useAuth();
  const { addArticle, updateArticle, slugs, setSlugs } = useArticles();
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    const currentSlug = currentArticle?.slug;
    // The same title keeps its slug, so that links to the article still work.
    // With waiting changes, that is the waiting title or the published one.
    const sameTitle = [initialArticle, currentArticle].find(
      (article) => article?.title === data.title,
    );
    const newSlug = sameTitle?.slug ?? generateSlug(data.title);

    if (!newSlug) {
      setError(
        "title",
        { message: "Title must contain at least 3 letters (a-z) or digits" },
        { shouldFocus: true },
      );
      return;
    }
    if (isReservedSlug(newSlug)) {
      setError(
        "title",
        {
          message: `The address "${newSlug}" is reserved. Add another word to the title.`,
        },
        { shouldFocus: true },
      );
      return;
    }
    if (slugs.includes(newSlug) && newSlug !== currentSlug) {
      toast.error("Slug already exists. Please choose a different title.");
      return;
    }

    const newData = { ...data, slug: newSlug };
    try {
      const result = inEditingMode
        ? await updateArticle(id, newData)
        : { status: 201, article: await addArticle(newData) };
      // The response has the published slug while a new one waits for review
      setSlugs((current) => [
        ...current.filter((slug) => slug !== currentSlug),
        result.article.slug,
      ]);
      showSaveResult(result, user?.role === "admin");
      navigate("/articles/my-articles", { replace: true });
    } catch {
      // The HTTP client already showed why. The editor stays open with the text.
    }
  };

  return (
    <form className={className} onSubmit={handleSubmit(onSubmit)}>
      {children}
    </form>
  );
}

export default MEForm;
