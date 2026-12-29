import { EditorSelection, EditorState } from "@codemirror/state";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { expect, test } from "vitest";
import {
  insertCodeBlock,
  insertDivider,
  insertLink,
  insertTable,
  setLineStart,
  toggleInline,
} from "@/lib/liveMarkdown/commands";

/** A state where [ and ] in `text` mark the selection, or | the cursor */
function stateOf(text) {
  const cursor = text.indexOf("|");
  if (cursor >= 0) {
    return EditorState.create({
      doc: text.replace("|", ""),
      selection: EditorSelection.cursor(cursor),
      extensions: [markdown({ base: markdownLanguage })],
    });
  }
  const from = text.indexOf("[");
  const to = text.indexOf("]") - 1;
  return EditorState.create({
    doc: text.replace("[", "").replace("]", ""),
    selection: EditorSelection.range(from, to),
    extensions: [markdown({ base: markdownLanguage })],
  });
}

/** The text after the change, with the selection marked the same way */
function after(fn, text, ...args) {
  const { state } = fn(stateOf(text), ...args);
  const { from, to } = state.selection.main;
  const doc = state.doc.toString();
  return from === to
    ? `${doc.slice(0, from)}|${doc.slice(from)}`
    : `${doc.slice(0, from)}[${doc.slice(from, to)}]${doc.slice(to)}`;
}

test("bold wraps the selection, and takes the marks off again", () => {
  expect(after(toggleInline, "A [loud] word", "**")).toBe("A **[loud]** word");
  expect(after(toggleInline, "A **[loud]** word", "**")).toBe("A [loud] word");
  expect(after(toggleInline, "A [**loud**] word", "**")).toBe("A [loud] word");
});

test("with no selection, a mark wraps the word under the cursor", () => {
  expect(after(toggleInline, "A lo|ud word", "_")).toBe("A _[loud]_ word");
  expect(after(toggleInline, "Done. |", "**")).toBe("Done. **|**");
});

test("headings, quotes and lists start the line, and toggle off", () => {
  expect(after(setLineStart, "What chan|ged", "h2")).toBe("## What chan|ged");
  expect(after(setLineStart, "## What chan|ged", "h2")).toBe("What chan|ged");
  expect(after(setLineStart, "## What chan|ged", "h3")).toBe(
    "### What chan|ged",
  );
  expect(after(setLineStart, "Wise |words", "quote")).toBe("> Wise |words");
});

test("numbered lists count the selected lines, and replace other marks", () => {
  expect(after(setLineStart, "[milk\neggs\nbread]", "number")).toBe(
    "1. [milk\n2. eggs\n3. bread]",
  );
  expect(after(setLineStart, "[1. milk\n2. eggs]", "bullet")).toBe(
    "[- milk\n- eggs]",
  );
  expect(after(setLineStart, "- mi|lk", "task")).toBe("- [ ] mi|lk");
});

test("a link keeps the text and selects the address to type over", () => {
  expect(after(insertLink, "See [the guide] now")).toBe(
    "See [the guide]([https://]) now",
  );
  expect(after(insertLink, "See | now")).toBe(
    "See [[Link text]](https://) now",
  );
  expect(after(insertLink, "|", true)).toBe("![[Description]](https://)");
});

test("blocks go on lines of their own", () => {
  expect(after(insertCodeBlock, "Intro|")).toBe("Intro\n\n```\n[code]\n```");
  expect(after(insertCodeBlock, "[let a = 1;]")).toBe("```\nlet a = 1;\n```|");
  expect(after(insertDivider, "|")).toBe("---\n|");
  expect(after(insertTable, "|")).toBe(
    "| [Column] | Column |\n| --- | --- |\n| Text | Text |",
  );
});
