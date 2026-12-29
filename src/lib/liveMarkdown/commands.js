import { EditorSelection } from "@codemirror/state";

/**
 * Formatting for the editor's bar and shortcuts. Each one takes the editor
 * state and returns the change to make, so it can be tested without a page.
 * Every change only types markdown, the same as writing it by hand.
 */

/** Wraps each selection in a mark like ** or _, or takes the mark off again */
export function toggleInline(state, mark) {
  const size = mark.length;
  return state.update(
    state.changeByRange((range) => {
      const { doc } = state;
      const before = doc.sliceString(range.from - size, range.from);
      const after = doc.sliceString(range.to, range.to + size);
      // Marks just outside the selection: take them off
      if (before === mark && after === mark) {
        return {
          changes: [
            { from: range.from - size, to: range.from },
            { from: range.to, to: range.to + size },
          ],
          range: EditorSelection.range(range.from - size, range.to - size),
        };
      }
      const text = doc.sliceString(range.from, range.to);
      // Marks inside the selection: take them off
      if (
        text.length >= size * 2 &&
        text.startsWith(mark) &&
        text.endsWith(mark)
      ) {
        return {
          changes: {
            from: range.from,
            to: range.to,
            insert: text.slice(size, text.length - size),
          },
          range: EditorSelection.range(range.from, range.to - size * 2),
        };
      }
      // Nothing selected: wrap the word under the cursor, or start a mark
      let from = range.from;
      let to = range.to;
      if (range.empty) {
        const word = state.wordAt(range.head);
        if (word) ({ from, to } = word);
      }
      return {
        changes: [
          { from, insert: mark },
          { from: to, insert: mark },
        ],
        range:
          from === to
            ? EditorSelection.cursor(from + size)
            : EditorSelection.range(from + size, to + size),
      };
    }),
    { scrollIntoView: true, userEvent: "input.format" },
  );
}

const LINE_PREFIX =
  /^(\s*)(#{1,6}\s+|>\s?|[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+[.)]\s+)?/;

/** The lines the selection touches, each once */
function selectedLines(state) {
  const seen = new Set();
  const lines = [];
  for (const range of state.selection.ranges) {
    for (let pos = range.from; pos <= range.to;) {
      const line = state.doc.lineAt(pos);
      if (!seen.has(line.number)) {
        seen.add(line.number);
        lines.push(line);
      }
      if (line.to + 1 > range.to) break;
      pos = line.to + 1;
    }
  }
  return lines;
}

/**
 * Sets what starts each selected line: a heading, a quote or a list mark.
 * When every line already starts that way, the mark comes off instead.
 * `kind` is "h2", "h3", "quote", "bullet", "number" or "task".
 */
export function setLineStart(state, kind) {
  const lines = selectedLines(state);
  const prefixFor = (index) => {
    switch (kind) {
      case "h1":
        return "# ";
      case "h2":
        return "## ";
      case "h3":
        return "### ";
      case "quote":
        return "> ";
      case "bullet":
        return "- ";
      case "task":
        return "- [ ] ";
      case "number":
        return `${index + 1}. `;
      default:
        return "";
    }
  };
  const has = (current) => {
    const mark = current.trim();
    switch (kind) {
      case "h1":
        return mark === "#";
      case "h2":
        return mark === "##";
      case "h3":
        return mark === "###";
      case "quote":
        return mark.startsWith(">");
      case "task":
        return /^[-*+]\s+\[[ xX]\]$/.test(mark);
      case "bullet":
        return /^[-*+]$/.test(mark);
      case "number":
        return /^\d+[.)]$/.test(mark);
      default:
        return false;
    }
  };
  const all = lines.every((line) => has(LINE_PREFIX.exec(line.text)[2] ?? ""));
  const changes = lines.map((line, index) => {
    const [whole, indent] = LINE_PREFIX.exec(line.text);
    return {
      from: line.from + indent.length,
      to: line.from + whole.length,
      insert: all ? "" : prefixFor(index),
    };
  });
  return state.update({
    changes,
    scrollIntoView: true,
    userEvent: "input.format",
  });
}

/** Puts new text on lines of its own at the cursor, and selects `select` */
function insertBlock(state, text, select) {
  const range = state.selection.main;
  const { doc } = state;
  const line = doc.lineAt(range.from);
  const lineEnd = doc.lineAt(range.to);
  const selected = doc.sliceString(range.from, range.to);
  const block = typeof text === "function" ? text(selected) : text;
  const empty = line.text.trim() === "" && lineEnd.number === line.number;
  // Whole lines are replaced when the selection covers text, so it moves inside
  const from = selected ? line.from : empty ? line.from : line.to;
  const to = selected ? lineEnd.to : empty ? line.to : line.to;
  const before = from > 0 && !empty && !selected ? "\n\n" : "";
  const insert = `${before}${block}`;
  const offset = select ? insert.indexOf(select) : -1;
  const anchor = offset >= 0 ? from + offset : from + insert.length;
  return state.update({
    changes: { from, to, insert },
    selection: EditorSelection.range(
      anchor,
      offset >= 0 ? anchor + select.length : anchor,
    ),
    scrollIntoView: true,
    userEvent: "input.format",
  });
}

/** A link around the selection, with the address selected to type over */
export function insertLink(state, image = false) {
  const range = state.selection.main;
  const label =
    state.doc.sliceString(range.from, range.to) ||
    (image ? "Description" : "Link text");
  const start = image ? "![" : "[";
  const insert = `${start}${label}](https://)`;
  const urlFrom = range.from + start.length + label.length + 2;
  const hadText = range.from !== range.to;
  return state.update({
    changes: { from: range.from, to: range.to, insert },
    selection: hadText
      ? EditorSelection.range(urlFrom, urlFrom + "https://".length)
      : EditorSelection.range(
          range.from + start.length,
          range.from + start.length + label.length,
        ),
    scrollIntoView: true,
    userEvent: "input.format",
  });
}

export const insertCodeBlock = (state) =>
  insertBlock(
    state,
    (selected) => `\`\`\`\n${selected || "code"}\n\`\`\``,
    state.selection.main.empty ? "code" : null,
  );

export const insertTable = (state) =>
  insertBlock(
    state,
    "| Column | Column |\n| --- | --- |\n| Text | Text |",
    "Column",
  );

export const insertDivider = (state) => insertBlock(state, "---\n");

/** Turns a state function into a command for keys and buttons */
export const run =
  (fn, ...args) =>
  (view) => {
    const transaction = fn(view.state, ...args);
    if (!transaction) return false;
    view.dispatch(transaction);
    view.focus();
    return true;
  };
