import { syntaxTree } from "@codemirror/language";
import { Decoration, WidgetType } from "@codemirror/view";

/**
 * Live preview: the markdown is the text being edited, and this only changes
 * how it looks. Lines the cursor or selection touch show all their marks.
 * Every other line hides them and is styled like the article page.
 */

/** Blocks that only make sense whole, so the cursor in one line reveals all */
const WHOLE_BLOCKS = new Set(["FencedCode", "Table", "HTMLBlock"]);

/** Bullet list marks shown as a dot when their line isn't being edited */
const BULLETS = new Set(["-", "*", "+"]);

/**
 * The lines to show as plain markdown: every line a selection range touches,
 * widened to whole code blocks and tables. With no focus there are none.
 */
export function activeLines(state, hasFocus = true) {
  const lines = new Set();
  if (!hasFocus) return lines;
  const { doc } = state;
  for (const range of state.selection.ranges) {
    const first = doc.lineAt(range.from).number;
    const last = doc.lineAt(range.to).number;
    for (let n = first; n <= last; n++) lines.add(n);
  }
  const tree = syntaxTree(state);
  for (const n of [...lines]) {
    const line = doc.line(n);
    let node = tree.resolveInner(line.from, 1);
    while (node) {
      if (WHOLE_BLOCKS.has(node.name)) {
        const from = doc.lineAt(node.from).number;
        const to = doc.lineAt(node.to).number;
        for (let k = from; k <= to; k++) lines.add(k);
        break;
      }
      node = node.parent;
    }
  }
  return lines;
}

/** Only web addresses open from the editor, never scripts */
export function safeUrl(url) {
  const text = String(url ?? "").trim();
  return /^(https?:\/\/|mailto:)/i.test(text) ? text : null;
}

class BulletWidget extends WidgetType {
  eq() {
    return true;
  }
  toDOM() {
    const span = document.createElement("span");
    span.className = "cm-lp-bullet";
    span.textContent = "•";
    span.setAttribute("aria-hidden", "true");
    return span;
  }
}

class CheckboxWidget extends WidgetType {
  constructor(checked, pos) {
    super();
    this.checked = checked;
    this.pos = pos;
  }
  eq(other) {
    return other.checked === this.checked && other.pos === this.pos;
  }
  toDOM() {
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = this.checked;
    box.className = "cm-lp-task";
    box.dataset.taskPos = String(this.pos);
    box.setAttribute(
      "aria-label",
      this.checked ? "Done, tick to undo" : "To do, tick when done",
    );
    return box;
  }
  ignoreEvent() {
    return false;
  }
}

class ImageWidget extends WidgetType {
  constructor(src, alt) {
    super();
    this.src = src;
    this.alt = alt;
  }
  eq(other) {
    return other.src === this.src && other.alt === this.alt;
  }
  toDOM() {
    const wrap = document.createElement("span");
    wrap.className = "cm-lp-image";
    if (this.src) {
      const img = document.createElement("img");
      img.src = this.src;
      img.alt = this.alt;
      img.loading = "lazy";
      wrap.append(img);
    } else {
      wrap.textContent = this.alt || "Image";
    }
    return wrap;
  }
}

class RuleWidget extends WidgetType {
  eq() {
    return true;
  }
  toDOM() {
    const hr = document.createElement("span");
    hr.className = "cm-lp-hr";
    hr.setAttribute("aria-hidden", "true");
    return hr;
  }
}

const hide = Decoration.replace({});
const lineClass = (cls) => Decoration.line({ class: cls });
const markClass = (cls, attributes) =>
  Decoration.mark(attributes ? { class: cls, attributes } : { class: cls });

/**
 * What to draw for the text between `from` and `to`, as a list of
 * `{ from, to, kind, value }`. `kind` says what happens: "hide" removes the
 * marks from view, "line" and "mark" add a style, "widget" draws something in
 * place of the text. Kept apart from CodeMirror's types so it can be tested.
 */
export function previewParts(state, { active = new Set(), from = 0, to } = {}) {
  const { doc } = state;
  const end = to ?? doc.length;
  const parts = [];
  const isActive = (pos) => active.has(doc.lineAt(pos).number);
  const add = (kind, start, stop, value) =>
    parts.push({ kind, from: start, to: stop, value });
  const eachLine = (start, stop, fn) => {
    for (let n = doc.lineAt(start).number; n <= doc.lineAt(stop).number; n++) {
      fn(doc.line(n));
    }
  };
  /** A mark and the spaces after it, like "## " or "> " */
  const markWithSpace = (start, stop) => {
    let finish = stop;
    while (
      finish < doc.lineAt(stop).to &&
      doc.sliceString(finish, finish + 1) === " "
    )
      finish++;
    return finish;
  };

  syntaxTree(state).iterate({
    from,
    to: end,
    enter(node) {
      const { name } = node;

      const heading = /^ATXHeading(\d)$/.exec(name);
      if (heading) {
        const line = doc.lineAt(node.from);
        add("line", line.from, line.from, `cm-lp-h${heading[1]}`);
        return;
      }
      const setext = /^SetextHeading(\d)$/.exec(name);
      if (setext) {
        const first = doc.lineAt(node.from);
        add("line", first.from, first.from, `cm-lp-h${setext[1]}`);
        return;
      }

      switch (name) {
        case "HeaderMark": {
          if (node.node.parent?.name.startsWith("SetextHeading")) {
            if (!isActive(node.from)) {
              const line = doc.lineAt(node.from);
              add("line", line.from, line.from, "cm-lp-fence");
              add("hide", node.from, node.to);
            }
            return;
          }
          if (!isActive(node.from)) {
            add("hide", node.from, markWithSpace(node.from, node.to));
          }
          return;
        }
        case "Emphasis":
          add("mark", node.from, node.to, "cm-lp-em");
          return;
        case "StrongEmphasis":
          add("mark", node.from, node.to, "cm-lp-strong");
          return;
        case "Strikethrough":
          add("mark", node.from, node.to, "cm-lp-strike");
          return;
        case "InlineCode":
          add("mark", node.from, node.to, "cm-lp-code");
          return;
        case "EmphasisMark":
        case "StrikethroughMark":
        case "CodeMark": {
          if (node.node.parent?.name === "FencedCode") {
            if (!isActive(node.from)) add("hide", node.from, node.to);
            return;
          }
          if (isActive(node.from))
            add("mark", node.from, node.to, "cm-lp-mark");
          else add("hide", node.from, node.to);
          return;
        }
        case "Link": {
          const marks = [];
          let url = null;
          for (
            let child = node.node.firstChild;
            child;
            child = child.nextSibling
          ) {
            if (child.name === "LinkMark") marks.push(child);
            if (child.name === "URL")
              url = doc.sliceString(child.from, child.to);
          }
          // [label](url) has the marks [ ] ( ), a reference link only [ ]
          if (marks.length >= 2) {
            const labelFrom = marks[0].to;
            const labelTo = marks[1].from;
            const href = safeUrl(url);
            add(
              "mark",
              labelFrom,
              labelTo,
              href ? { cls: "cm-lp-link", href } : { cls: "cm-lp-link" },
            );
            if (!isActive(node.from)) {
              add("hide", marks[0].from, marks[0].to);
              add("hide", marks[1].from, node.to);
            } else {
              add("mark", marks[1].from, node.to, "cm-lp-mark");
            }
          }
          return;
        }
        case "Image": {
          if (
            isActive(node.from) ||
            doc.lineAt(node.from).number !== doc.lineAt(node.to).number
          )
            return false;
          let url = null;
          const marks = [];
          for (
            let child = node.node.firstChild;
            child;
            child = child.nextSibling
          ) {
            if (child.name === "LinkMark") marks.push(child);
            if (child.name === "URL")
              url = doc.sliceString(child.from, child.to);
          }
          const alt =
            marks.length >= 2
              ? doc.sliceString(marks[0].to, marks[1].from)
              : "";
          const src = safeUrl(url);
          add("widget", node.from, node.to, {
            type: "image",
            src: src && !src.startsWith("mailto:") ? src : null,
            alt,
          });
          return false;
        }
        case "URL":
          if (node.node.parent?.name === "Autolink") {
            const href = safeUrl(doc.sliceString(node.from, node.to));
            add(
              "mark",
              node.from,
              node.to,
              href ? { cls: "cm-lp-link", href } : { cls: "cm-lp-link" },
            );
          }
          return;
        case "Blockquote":
          eachLine(node.from, node.to, (line) =>
            add("line", line.from, line.from, "cm-lp-quote"),
          );
          return;
        case "QuoteMark":
          if (!isActive(node.from))
            add("hide", node.from, markWithSpace(node.from, node.to));
          else add("mark", node.from, node.to, "cm-lp-mark");
          return;
        case "ListMark": {
          const mark = doc.sliceString(node.from, node.to);
          const item = node.node.parent;
          const hasTask = item?.getChild("Task");
          if (isActive(node.from)) {
            add("mark", node.from, node.to, "cm-lp-mark");
          } else if (BULLETS.has(mark)) {
            if (hasTask)
              add("hide", node.from, markWithSpace(node.from, node.to));
            else add("widget", node.from, node.to, { type: "bullet" });
          } else {
            add("mark", node.from, node.to, "cm-lp-number");
          }
          return;
        }
        case "TaskMarker": {
          if (isActive(node.from)) {
            add("mark", node.from, node.to, "cm-lp-mark");
            return;
          }
          const checked = /x/i.test(doc.sliceString(node.from, node.to));
          add("widget", node.from, node.to, {
            type: "task",
            checked,
            pos: node.from,
          });
          return;
        }
        case "HorizontalRule": {
          const line = doc.lineAt(node.from);
          if (!isActive(node.from)) {
            add("line", line.from, line.from, "cm-lp-ruleline");
            add("widget", node.from, node.to, { type: "rule" });
          }
          return;
        }
        case "FencedCode": {
          eachLine(node.from, node.to, (line) =>
            add("line", line.from, line.from, "cm-lp-codeblock"),
          );
          if (!isActive(node.from)) {
            const first = doc.lineAt(node.from);
            const last = doc.lineAt(node.to);
            add("line", first.from, first.from, "cm-lp-fence");
            if (last.number !== first.number)
              add("line", last.from, last.from, "cm-lp-fence");
          }
          return;
        }
        case "CodeInfo":
          if (!isActive(node.from)) add("hide", node.from, node.to);
          return;
        case "Table":
          eachLine(node.from, node.to, (line) =>
            add("line", line.from, line.from, "cm-lp-table"),
          );
          return;
        case "TableDelimiter":
          add("mark", node.from, node.to, "cm-lp-mark");
          return;
        default:
          return;
      }
    },
  });
  return parts;
}

/** Turns the parts into CodeMirror decorations */
export function previewDecorations(state, options) {
  const decorations = [];
  for (const part of previewParts(state, options)) {
    switch (part.kind) {
      case "hide":
        if (part.to > part.from)
          decorations.push(hide.range(part.from, part.to));
        break;
      case "line":
        decorations.push(lineClass(part.value).range(part.from));
        break;
      case "mark":
        if (part.to > part.from) {
          const value =
            typeof part.value === "string"
              ? markClass(part.value)
              : markClass(
                  part.value.cls,
                  part.value.href
                    ? { "data-href": part.value.href }
                    : undefined,
                );
          decorations.push(value.range(part.from, part.to));
        }
        break;
      case "widget": {
        const { type } = part.value;
        const widget =
          type === "bullet"
            ? new BulletWidget()
            : type === "task"
              ? new CheckboxWidget(part.value.checked, part.value.pos)
              : type === "image"
                ? new ImageWidget(part.value.src, part.value.alt)
                : new RuleWidget();
        decorations.push(
          Decoration.replace({ widget }).range(part.from, part.to),
        );
        break;
      }
      default:
        break;
    }
  }
  return Decoration.set(decorations, true);
}
