import { EditorSelection, EditorState } from "@codemirror/state";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { describe, expect, test } from "vitest";
import { activeLines, previewParts, safeUrl } from "@/lib/liveMarkdown/preview";

/** An editor state with the cursor at `cursor`, or no focus when it's null */
const stateOf = (doc, cursor = null) =>
  EditorState.create({
    doc,
    selection: cursor === null ? undefined : EditorSelection.cursor(cursor),
    extensions: [markdown({ base: markdownLanguage })],
  });

/** The text each hidden part covers */
function hidden(doc, cursor = null) {
  const state = stateOf(doc, cursor);
  const active = activeLines(state, cursor !== null);
  return previewParts(state, { active })
    .filter((part) => part.kind === "hide")
    .map((part) => doc.slice(part.from, part.to));
}

const kinds = (doc, cursor = null) => {
  const state = stateOf(doc, cursor);
  return previewParts(state, { active: activeLines(state, cursor !== null) });
};

describe("lines the cursor isn't on look like the article", () => {
  test("hides heading marks, and styles the line as a heading", () => {
    expect(hidden("## What changed")).toEqual(["## "]);
    expect(kinds("## What changed")).toContainEqual(
      expect.objectContaining({ kind: "line", value: "cm-lp-h2" }),
    );
  });

  test("hides the marks of bold, italic, strikethrough and code", () => {
    expect(hidden("A **bold**, _soft_, ~~old~~ and `code` word")).toEqual([
      "**",
      "**",
      "_",
      "_",
      "~~",
      "~~",
      "`",
      "`",
    ]);
  });

  test("shows a link's text and hides its address", () => {
    expect(hidden("See [the guide](https://example.com/guide) now")).toEqual([
      "[",
      "](https://example.com/guide)",
    ]);
    expect(
      kinds("See [the guide](https://example.com/guide) now"),
    ).toContainEqual(
      expect.objectContaining({
        kind: "mark",
        value: { cls: "cm-lp-link", href: "https://example.com/guide" },
      }),
    );
  });

  test("draws bullets, task boxes, dividers and images", () => {
    const doc =
      "- milk\n- [x] bread\n\n---\n\n![A loaf](https://example.com/loaf.jpg)";
    const widgets = kinds(doc)
      .filter((part) => part.kind === "widget")
      .map((part) => part.value);
    expect(widgets).toEqual([
      { type: "bullet" },
      { type: "task", checked: true, pos: doc.indexOf("[x]") },
      { type: "rule" },
      { type: "image", src: "https://example.com/loaf.jpg", alt: "A loaf" },
    ]);
  });

  test("hides quote marks and the fence lines of code", () => {
    expect(hidden("> Wise words")).toEqual(["> "]);
    expect(hidden("```js\nlet a = 1;\n```")).toEqual(["```", "js", "```"]);
  });
});

describe("the line being edited shows its markdown", () => {
  test("keeps the marks of the cursor's line and hides the others", () => {
    const doc = "## First\n\n**Second** line";
    expect(hidden(doc, 3)).toEqual(["**", "**"]);
    expect(hidden(doc, doc.length)).toEqual(["## "]);
  });

  test("shows a whole code block or table while the cursor is inside", () => {
    const code = "Intro\n\n```js\nlet a = 1;\nlet b = 2;\n```";
    const inside = code.indexOf("let b");
    expect([...activeLines(stateOf(code, inside))].sort()).toEqual([
      3, 4, 5, 6,
    ]);
    expect(hidden(code, inside)).toEqual([]);

    const table = "| a | b |\n| --- | --- |\n| 1 | 2 |";
    expect([...activeLines(stateOf(table, 2))].sort()).toEqual([1, 2, 3]);
  });

  test("shows everything as article text when the editor isn't focused", () => {
    expect(activeLines(stateOf("# Title", 0), false).size).toBe(0);
  });

  test("works the same for Arabic text", () => {
    const doc = "## ما الذي تغيّر\n\nنص **مهم** هنا";
    expect(hidden(doc)).toEqual(["## ", "**", "**"]);
    expect(hidden(doc, doc.length)).toEqual(["## "]);
  });
});

test("opens only web and mail addresses from the editor", () => {
  expect(safeUrl("https://example.com")).toBe("https://example.com");
  expect(safeUrl("mailto:a@example.com")).toBe("mailto:a@example.com");
  expect(safeUrl("javascript:alert(1)")).toBeNull();
  expect(safeUrl("data:text/html,hi")).toBeNull();
  expect(safeUrl("")).toBeNull();
});
