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
    sendAfterSave,
  } = useMarkdownEditor();
  const { user } = useAuth();
  const { addArticle, updateArticle, submitArticleForReview, slugs, setSlugs } =
    useArticles();
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    // "Send for review" saves first, then submits what was saved
    const send = sendAfterSave.current;
    sendAfterSave.current = false;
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
      const canSend = ["draft", "rejected"].includes(result.article.status);
      if (send && canSend) {
        try {
          await submitArticleForReview(result.article._id);
          toast.success("Sent for review");
        } catch {
          // Saved, but not sent: the HTTP client already showed why
        }
      } else {
        showSaveResult(result, user?.role === "admin");
      }
      navigate("/articles/my-articles", { replace: true });
    } catch {
      // The HTTP client already showed why. The editor stays open with the text.
    }
  };

  const onInvalid = () => {
    sendAfterSave.current = false;
  };

  return (
    <form className={className} onSubmit={handleSubmit(onSubmit, onInvalid)}>
      {children}
    </form>
  );
}

export default MEForm;
