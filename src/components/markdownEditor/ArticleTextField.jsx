import { useRef, useState } from "react";
import { useController } from "react-hook-form";
import { FieldError } from "@/components/ui/field";
import LiveMarkdownEditor from "@/components/liveEditor/LiveMarkdownEditor";
import FormatBar from "@/components/markdownEditor/FormatBar";
import { useMarkdownEditor } from "@/hooks/useMarkdownEditor";
import { useKeyboardInset } from "@/hooks/useKeyboardInset";
import { isRightToLeft } from "@/lib/editorChecks";

const PLAIN_KEY = "editor-plain-text";

/** The article's text, with the formatting bar */
function ArticleTextField({ lang }) {
  const { control } = useMarkdownEditor();
  const { field, fieldState } = useController({ control, name: "markdown" });
  const editor = useRef(null);
  const [focused, setFocused] = useState(false);
  const [plain, setPlain] = useState(
    () => localStorage.getItem(PLAIN_KEY) === "true",
  );
  const keyboardInset = useKeyboardInset(focused);

  const changePlain = (next) => {
    setPlain(next);
    localStorage.setItem(PLAIN_KEY, String(next));
    editor.current?.focus();
  };

  return (
    <div
      className="flex flex-col"
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      <FormatBar
        getView={() => editor.current?.view}
        dir={isRightToLeft(lang) ? "rtl" : "ltr"}
        plain={plain}
        onPlainChange={changePlain}
        keyboardInset={keyboardInset}
      />
      <LiveMarkdownEditor
        ref={(instance) => {
          editor.current = instance;
          // Lets the form move to the text when it has an error
          field.ref(instance ? { focus: () => instance.focus() } : null);
        }}
        value={field.value}
        onChange={field.onChange}
        onBlur={field.onBlur}
        plain={plain}
        lang={lang}
        invalid={Boolean(fieldState.error)}
      />
      {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
    </div>
  );
}

export default ArticleTextField;
