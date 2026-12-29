import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentLess,
  indentMore,
} from "@codemirror/commands";
import { syntaxHighlighting, syntaxTree } from "@codemirror/language";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";
import {
  livePreview,
  livePreviewOn,
  lineDirection,
} from "@/lib/liveMarkdown/plugin";
import { posterHighlight, posterTheme } from "@/lib/liveMarkdown/theme";
import {
  insertLink,
  run,
  setLineStart,
  toggleInline,
} from "@/lib/liveMarkdown/commands";

/** Tab indents only inside a list, so the key still leaves the editor elsewhere */
const inList = (view) => {
  let node = syntaxTree(view.state).resolveInner(
    view.state.selection.main.head,
    -1,
  );
  for (; node; node = node.parent) if (node.name === "ListItem") return true;
  return false;
};

const formattingKeys = [
  { key: "Mod-b", run: run(toggleInline, "**") },
  { key: "Mod-i", run: run(toggleInline, "_") },
  { key: "Mod-Shift-x", run: run(toggleInline, "~~") },
  { key: "Mod-e", run: run(toggleInline, "`") },
  { key: "Mod-k", run: run(insertLink) },
  { key: "Mod-Shift-7", run: run(setLineStart, "number") },
  { key: "Mod-Shift-8", run: run(setLineStart, "bullet") },
  { key: "Mod-Shift-9", run: run(setLineStart, "task") },
  { key: "Tab", run: (view) => inList(view) && indentMore(view) },
  { key: "Shift-Tab", run: (view) => inList(view) && indentLess(view) },
];

/**
 * The article text, edited as markdown with a live preview: lines the cursor
 * isn't on look like the article, and the line it is on shows its markdown.
 * `value` and `onChange` work like a text field's.
 */
const LiveMarkdownEditor = forwardRef(function LiveMarkdownEditor(
  {
    value,
    onChange,
    onBlur,
    plain = false,
    lang,
    label = "Article text",
    id = "article-text",
    placeholderText = "Type your markdown here...",
    invalid = false,
    onReady,
    className,
  },
  ref,
) {
  const host = useRef(null);
  const view = useRef(null);
  const handlers = useRef({ onChange, onBlur });
  handlers.current = { onChange, onBlur };

  useImperativeHandle(ref, () => ({
    focus: () => view.current?.focus(),
    get view() {
      return view.current;
    },
  }));

  // One editor for the page's lifetime; later props reach it below
  useEffect(() => {
    const editor = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: value ?? "",
        extensions: [
          history(),
          keymap.of([...formattingKeys, ...historyKeymap, ...defaultKeymap]),
          markdown({ base: markdownLanguage, codeLanguages: languages }),
          syntaxHighlighting(posterHighlight),
          EditorView.lineWrapping,
          lineDirection,
          livePreview.of(plain ? [] : livePreviewOn),
          posterTheme,
          placeholder(placeholderText),
          EditorView.contentAttributes.of({
            id,
            "aria-label": label,
            "aria-multiline": "true",
            "aria-placeholder": placeholderText,
            role: "textbox",
            spellcheck: "true",
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              handlers.current.onChange?.(update.state.doc.toString());
            }
            if (update.focusChanged && !update.view.hasFocus) {
              handlers.current.onBlur?.();
            }
          }),
        ],
      }),
    });
    view.current = editor;
    onReady?.(editor);
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Text set from outside, like an article that finished loading
  useEffect(() => {
    const editor = view.current;
    if (!editor) return;
    const current = editor.state.doc.toString();
    if ((value ?? "") !== current) {
      editor.dispatch({
        changes: { from: 0, to: current.length, insert: value ?? "" },
      });
    }
  }, [value]);

  useEffect(() => {
    view.current?.dispatch({
      effects: livePreview.reconfigure(plain ? [] : livePreviewOn),
    });
  }, [plain]);

  useEffect(() => {
    const content = view.current?.contentDOM;
    if (!content) return;
    if (lang) content.setAttribute("lang", lang);
    else content.removeAttribute("lang");
    content.setAttribute("aria-invalid", invalid ? "true" : "false");
  }, [lang, invalid]);

  return <div ref={host} className={className} data-live-editor="" />;
});

export default LiveMarkdownEditor;
