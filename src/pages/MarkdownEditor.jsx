import { Link } from "react-router-dom";
import { Textarea } from "@/components/ui/textarea";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { ScrollArea } from "@radix-ui/react-scroll-area";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/api/errorMessage";
import { useMarkdownEditor } from "@/hooks/useMarkdownEditor";
import MEFooter from "@/components/markdownEditor/MEFooter";
import MEForm from "@/components/markdownEditor/MEForm";
import MEHeader from "@/components/markdownEditor/MEHeader";
import MarkdownDisplay from "@/components/article/MarkdownDisplay";

function MarkdownEditor() {
  const { markdownValue, register, isReady, loadError, retryLoading } =
    useMarkdownEditor();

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

  return (
    <MEForm className="flex flex-col h-screen">
      <MEHeader />

      <ScrollArea className="h-[calc(100vh-210px)]">
        <ResizablePanelGroup direction="horizontal">
          <ResizablePanel>
            {/* Markdown Editor */}
            <div className="h-full">
              <Textarea
                {...register("markdown")}
                className="h-full pt-5 w-full pb-16 font-mono rounded-none resize-none focus-visible:ring-0 border-0 focus-visible:border-0"
                placeholder="Type your markdown here..."
              />
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle />

          <ResizablePanel>
            {/* Preview */}
            <div className="h-full p-3 pt-5 overflow-y-auto pb-16">
              <MarkdownDisplay markdown={markdownValue} />
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </ScrollArea>

      <MEFooter />
    </MEForm>
  );
}

export default MarkdownEditor;
