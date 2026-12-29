import { HighlightStyle } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";

/** The editor in the Poster style, close to the article page */
export const posterTheme = EditorView.theme({
  "&": {
    color: "var(--foreground)",
    backgroundColor: "transparent",
    fontSize: "18px",
  },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": {
    fontFamily: "var(--font-text)",
    lineHeight: "1.7",
    overflow: "visible",
  },
  ".cm-content": {
    padding: "12px 0 40vh",
    caretColor: "var(--chart-1)",
    minHeight: "12rem",
  },
  ".cm-line": { padding: "0", textAlign: "start" },
  ".cm-cursor, .cm-dropCursor": {
    borderLeftColor: "var(--chart-1)",
    borderLeftWidth: "2px",
  },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection":
    { backgroundColor: "color-mix(in oklab, var(--work) 45%, transparent)" },
  ".cm-placeholder": { color: "var(--muted-foreground)" },

  // Headings as big as on the article page
  ".cm-lp-h1": {
    fontSize: "2em",
    fontWeight: "800",
    lineHeight: "1.15",
    letterSpacing: "-0.03em",
    paddingTop: "0.5em !important",
  },
  ".cm-lp-h2": {
    fontSize: "1.5em",
    fontWeight: "800",
    lineHeight: "1.2",
    letterSpacing: "-0.02em",
    paddingTop: "0.5em !important",
  },
  ".cm-lp-h3": {
    fontSize: "1.25em",
    fontWeight: "700",
    lineHeight: "1.3",
    paddingTop: "0.3em !important",
  },
  ".cm-lp-h4, .cm-lp-h5, .cm-lp-h6": { fontWeight: "700" },
  ".cm-lp-strong": { fontWeight: "700" },
  ".cm-lp-em": { fontStyle: "italic" },
  ".cm-lp-strike": { textDecoration: "line-through" },
  ".cm-lp-code": {
    fontFamily: "var(--font-code)",
    fontSize: "0.88em",
    backgroundColor: "var(--muted)",
    borderRadius: "4px",
    padding: "0.1em 0.25em",
  },
  ".cm-lp-link": {
    color: "var(--chart-1)",
    textDecoration: "underline",
    textUnderlineOffset: "3px",
  },
  // The markdown marks on the line being edited
  ".cm-lp-mark": { color: "var(--muted-foreground)" },
  ".cm-lp-number": { color: "var(--muted-foreground)", fontWeight: "600" },
  ".cm-lp-bullet": {
    display: "inline-block",
    width: "1ch",
    color: "var(--foreground)",
    fontWeight: "800",
  },
  ".cm-lp-task": {
    width: "1em",
    height: "1em",
    margin: "0 0.35em 0 0",
    verticalAlign: "-0.1em",
    accentColor: "var(--chart-1)",
    cursor: "pointer",
  },
  ".cm-lp-quote": {
    borderInlineStart: "4px solid var(--foreground)",
    paddingInlineStart: "16px !important",
    color: "var(--muted-foreground)",
  },
  ".cm-lp-codeblock": {
    fontFamily: "var(--font-code)",
    fontSize: "15px",
    lineHeight: "1.6",
    backgroundColor: "var(--muted)",
    paddingInline: "14px !important",
  },
  ".cm-lp-fence": {
    fontSize: "12px",
    lineHeight: "1.2",
    color: "var(--muted-foreground)",
  },
  ".cm-lp-table": {
    fontFamily: "var(--font-code)",
    fontSize: "15px",
    whiteSpace: "pre",
  },
  ".cm-lp-ruleline": { lineHeight: "1" },
  ".cm-lp-hr": {
    display: "inline-block",
    width: "100%",
    height: "0",
    borderTop: "2px solid var(--foreground)",
    verticalAlign: "middle",
  },
  ".cm-lp-image img": {
    display: "block",
    maxWidth: "100%",
    maxHeight: "320px",
    margin: "8px 0",
    border: "2px solid var(--foreground)",
  },
  ".cm-lp-image": { display: "inline-block", color: "var(--muted-foreground)" },
});

/** Colours for markdown signs and for code inside code blocks */
export const posterHighlight = HighlightStyle.define([
  { tag: tags.heading, fontWeight: "800" },
  { tag: tags.strong, fontWeight: "700" },
  { tag: tags.emphasis, fontStyle: "italic" },
  { tag: tags.strikethrough, textDecoration: "line-through" },
  { tag: tags.processingInstruction, color: "var(--muted-foreground)" },
  { tag: [tags.link, tags.url], color: "var(--chart-1)" },
  { tag: tags.monospace, fontFamily: "var(--font-code)" },
  { tag: tags.quote, color: "var(--muted-foreground)" },
  {
    tag: [tags.keyword, tags.controlKeyword, tags.modifier],
    color: "var(--chart-1)",
    fontWeight: "600",
  },
  { tag: [tags.string, tags.special(tags.string)], color: "var(--chart-2)" },
  {
    tag: [tags.number, tags.bool, tags.null, tags.atom],
    color: "var(--chart-3)",
  },
  {
    tag: [tags.comment, tags.lineComment, tags.blockComment],
    color: "var(--muted-foreground)",
    fontStyle: "italic",
  },
  {
    tag: [tags.function(tags.variableName), tags.function(tags.propertyName)],
    color: "var(--chart-4)",
  },
  {
    tag: [tags.typeName, tags.className, tags.tagName],
    color: "var(--chart-5)",
  },
]);
