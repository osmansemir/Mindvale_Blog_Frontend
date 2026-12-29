import { useNavigate } from "react-router-dom";
import { useMarkdownEditor } from "@/hooks/useMarkdownEditor";
import { useArticles } from "@/hooks/useArticles";
import { generateSlug } from "@/lib/slug";
import { toast } from "sonner";

function MEForm({ children, className }) {
  const { handleSubmit, setError, inEditingMode, id, initialArticle } =
    useMarkdownEditor();
  const { addArticle, updateArticle, slugs, setSlugs } = useArticles();
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    const initialSlug = initialArticle?.slug;
    // The same title keeps its slug, so that links to the article still work
    const newSlug =
      data.title === initialArticle?.title
        ? initialSlug
        : generateSlug(data.title);

    if (!newSlug) {
      setError(
        "title",
        { message: "Title must contain at least 3 letters (a-z) or digits" },
        { shouldFocus: true },
      );
      return;
    }
    if (slugs.includes(newSlug) && newSlug !== initialSlug) {
      toast.error("Slug already exists. Please choose a different title.");
      return;
    }

    const newData = { ...data, slug: newSlug };
    try {
      const savedArticle = inEditingMode
        ? (await updateArticle(id, newData)).article
        : await addArticle(newData);
      setSlugs((current) => [
        ...current.filter((slug) => slug !== initialSlug),
        savedArticle.slug,
      ]);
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
