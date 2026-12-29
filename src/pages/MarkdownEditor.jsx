import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getErrorMessage } from "@/api/errorMessage";
import { useMarkdownEditor } from "@/hooks/useMarkdownEditor";
import MEForm from "@/components/markdownEditor/MEForm";
import EditorTopBar, {
  SendForReviewButton,
} from "@/components/markdownEditor/EditorTopBar";
import TitleFields from "@/components/markdownEditor/TitleFields";
import ArticleTextField from "@/components/markdownEditor/ArticleTextField";
import DetailsPanel from "@/components/markdownEditor/DetailsPanel";
import ArticlePreview from "@/components/markdownEditor/ArticlePreview";
import { canSendForReview, reviewChecks } from "@/lib/editorChecks";

const NARROW = "(max-width: 1023px)";

/** True on screens too narrow for the details panel beside the text */
function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches);
  useEffect(() => {
    const query = window.matchMedia(NARROW);
    const change = () => setNarrow(query.matches);
    query.addEventListener?.("change", change);
    return () => query.removeEventListener?.("change", change);
  }, []);
  return narrow;
}

/** The article editor in the Focus layout: one column, details beside it */
function MarkdownEditor() {
  const { isReady, loadError, retryLoading, watch, errors, currentArticle } =
    useMarkdownEditor();
  const narrow = useNarrow();
  const [mode, setMode] = useState("write");
  const [detailsOpen, setDetailsOpen] = useState(!narrow);
  const [title, description, tags, markdown, language] = watch([
    "title",
    "description",
    "tags",
    "markdown",
    "language",
  ]);
  const toFix = reviewChecks({ title, description, tags, markdown }).filter(
    (check) => !check.done,
  ).length;

  // Problems with tags or the language are in the details, so show them
  useEffect(() => {
    if (errors.tags || errors.language) setDetailsOpen(true);
  }, [errors.tags, errors.language]);

  if (!isReady) {
    return (
      <main className="flex flex-col h-screen items-center justify-center gap-4 p-4 text-center">
        {loadError ? (
          <>
            <p>The article couldn't be loaded.</p>
            <p className="text-muted-foreground">
              {getErrorMessage(loadError)}
            </p>
            <div className="flex gap-2">
              <Button onClick={retryLoading}>Try again</Button>
              <Button asChild variant="outline">
                <Link to="/articles/my-articles">My articles</Link>
              </Button>
            </div>
          </>
        ) : (
          <p className="text-muted-foreground">Loading the article...</p>
        )}
      </main>
    );
  }

  const details = <DetailsPanel className="h-full" />;

  return (
    <MEForm className="flex h-dvh flex-col bg-background">
      <EditorTopBar
        mode={mode}
        onModeChange={setMode}
        detailsOpen={detailsOpen}
        onDetailsChange={setDetailsOpen}
        toFix={toFix}
      />

      <div className="flex min-h-0 flex-1">
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-[680px] flex-col gap-4 px-5 pt-8 pb-28 sm:px-10 lg:pb-16">
            {/* Kept while previewing, so the text keeps its undo history */}
            <div hidden={mode !== "write"} className="flex flex-col gap-4">
              <TitleFields lang={language} />
              <ArticleTextField lang={language} />
            </div>
            {mode === "preview" && <ArticlePreview />}
          </div>
        </main>

        {!narrow && detailsOpen && (
          <aside
            id="editor-details"
            aria-label="Details"
            className="w-[300px] shrink-0 overflow-y-auto border-s-2 border-foreground bg-card p-5"
          >
            <h2 className="mb-5 text-[22px] font-extrabold tracking-tight">
              Details
            </h2>
            {details}
          </aside>
        )}
      </div>

      {narrow && (
        <>
          <div className="flex shrink-0 gap-2 border-t-2 border-foreground bg-card p-3">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setDetailsOpen(true)}
              className="flex-1 border-foreground bg-work text-work-foreground hover:bg-work/85 hover:text-work-foreground"
            >
              {toFix > 0 ? `Details, ${toFix} to fix` : "Details"}
            </Button>
            {canSendForReview(currentArticle) && (
              <SendForReviewButton className="h-11 flex-1" />
            )}
          </div>
          <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
            <SheetContent
              side="bottom"
              id="editor-details"
              className="max-h-[85dvh] overflow-y-auto p-5"
            >
              <SheetHeader className="p-0">
                <SheetTitle className="text-[22px] font-extrabold">
                  Details
                </SheetTitle>
                <SheetDescription>
                  Tags, language and what's left before review.
                </SheetDescription>
              </SheetHeader>
              {details}
            </SheetContent>
          </Sheet>
        </>
      )}
    </MEForm>
  );
}

export default MarkdownEditor;
