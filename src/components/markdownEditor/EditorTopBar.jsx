import { ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/ModeToggle";
import ConfirmActionDialog from "@/components/article/ConfirmActionDialog";
import { useMarkdownEditor } from "@/hooks/useMarkdownEditor";
import { cn } from "@/lib/utils";
import { articleState, canSendForReview } from "@/lib/editorChecks";

/** Write and Preview, as one switch */
function ModeSwitch({ mode, onModeChange, className }) {
  return (
    <div
      role="group"
      aria-label="View"
      className={cn(
        "flex overflow-hidden rounded-full border-2 border-foreground",
        className,
      )}
    >
      {["write", "preview"].map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          onClick={() => onModeChange(value)}
          className="h-9 px-3 text-sm font-semibold sm:px-4 aria-pressed:bg-foreground aria-pressed:text-background"
        >
          {value === "write" ? "Write" : "Preview"}
        </button>
      ))}
    </div>
  );
}

export function SendForReviewButton({ className }) {
  const { isSubmitting, sendAfterSave } = useMarkdownEditor();
  return (
    <Button
      type="submit"
      className={className}
      disabled={isSubmitting}
      onClick={() => {
        sendAfterSave.current = true;
      }}
    >
      Send for review
    </Button>
  );
}

function BackLink() {
  const { isDirty } = useMarkdownEditor();
  const navigate = useNavigate();
  // Phones show the shorter word, as the bar is narrow there
  const label = (
    <>
      <ArrowLeft aria-hidden="true" />
      <span className="sm:hidden">Back</span>
      <span className="hidden sm:inline">My articles</span>
    </>
  );
  if (!isDirty) {
    return (
      <Button asChild variant="ghost" size="sm">
        <Link to="/articles/my-articles" aria-label="My articles">
          {label}
        </Link>
      </Button>
    );
  }
  return (
    <ConfirmActionDialog
      onConfirm={() => navigate("/articles/my-articles")}
      action="Leave"
      title="Leave without saving?"
      description="Your changes since the last save will be lost."
    >
      <Button type="button" variant="ghost" size="sm" aria-label="My articles">
        {label}
      </Button>
    </ConfirmActionDialog>
  );
}

/** The bar at the top of the editor */
function EditorTopBar({
  mode,
  onModeChange,
  detailsOpen,
  onDetailsChange,
  toFix,
}) {
  const { isSubmitting, currentArticle } = useMarkdownEditor();
  const showSend = canSendForReview(currentArticle);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b-2 border-foreground bg-card px-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        <BackLink />
        <span className="hidden truncate text-sm text-muted-foreground md:inline">
          {articleState(currentArticle)}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <ModeSwitch mode={mode} onModeChange={onModeChange} />
        <Button
          type="button"
          variant="outline"
          aria-expanded={detailsOpen}
          aria-controls="editor-details"
          onClick={() => onDetailsChange(!detailsOpen)}
          className="hidden border-foreground bg-work text-work-foreground hover:bg-work/85 hover:text-work-foreground lg:inline-flex"
        >
          {toFix > 0 ? `Details, ${toFix} to fix` : "Details"}
        </Button>
        <span className="hidden sm:inline-flex">
          <ModeToggle />
        </span>
        <Button type="submit" variant="outline" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save"}
        </Button>
        {showSend && <SendForReviewButton className="hidden lg:inline-flex" />}
      </div>
    </header>
  );
}

export default EditorTopBar;
