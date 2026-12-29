import { createContext, useState, useEffect, useRef } from "react";
import { z } from "zod";
import { useParams } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useArticles } from "../hooks/useArticles";

//eslint-disable-next-line
export const MarkdownEditorContext = createContext();

// Define validation schema (slug, author, and featured are auto-generated)
const articleSchema = z.object({
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title must be less than 100 characters"),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters")
    .max(500, "Description must be less than 500 characters"),
  tags: z.array(z.string()).min(1, "At least one tag is required"),
  markdown: z.string().min(20, "Markdown must be at least 20 characters"),
  language: z.string().regex(/^[a-z]{2}$/, "Pick a language"),
});

export function MarkdownEditorProvider({ children }) {
  const { id } = useParams();
  const { getArticleForEditing } = useArticles();
  const inEditingMode = Boolean(id);
  // What the form starts from, and the article as it is without waiting changes
  const [initialArticle, setInitialArticle] = useState(null);
  const [currentArticle, setCurrentArticle] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  // Load article if editing
  useEffect(() => {
    if (!id) return;
    let ignore = false;
    const fetchArticle = async () => {
      setInitialArticle(null);
      setLoadError(null);
      try {
        const article = await getArticleForEditing(id);
        if (ignore) return;
        // Starting without the waiting changes would undo them
        const formArticle = {
          ...article,
          language: article.language ?? "en",
          ...article.pendingChanges?.changes,
        };
        reset(formArticle);
        setCurrentArticle(article);
        setInitialArticle(formArticle);
      } catch (error) {
        if (!ignore) setLoadError(error);
      }
    };
    fetchArticle();
    return () => {
      ignore = true;
    };
  }, [id, loadAttempt]); // eslint-disable-line

  const retryLoading = () => setLoadAttempt((attempt) => attempt + 1);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
    watch,
    control,
    reset,
    setError,
  } = useForm({
    resolver: zodResolver(articleSchema),
    defaultValues: {
      title: "",
      description: "",
      tags: [],
      markdown: "",
      language: "en",
      slug: "",
    },
  });

  const markdownValue = watch("markdown");
  // Set by "Send for review", so that saving goes on to submit the article
  const sendAfterSave = useRef(false);
  const value = {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    id,
    errors,
    isSubmitting,
    isDirty,
    sendAfterSave,
    markdownValue,
    control,
    initialArticle,
    currentArticle,
    inEditingMode,
    isReady: !inEditingMode || initialArticle !== null,
    loadError,
    retryLoading,
  };

  return (
    <MarkdownEditorContext.Provider value={value}>
      {children}
    </MarkdownEditorContext.Provider>
  );
}
