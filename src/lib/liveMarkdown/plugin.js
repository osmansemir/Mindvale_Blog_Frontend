import { Compartment } from "@codemirror/state";
import { Decoration, EditorView, ViewPlugin } from "@codemirror/view";
import { activeLines, previewDecorations } from "./preview";

/** Each line reads its own direction, so Arabic and English can mix */
const autoDirection = Decoration.line({ attributes: { dir: "auto" } });

function directionDecorations(view) {
  const decorations = [];
  for (const { from, to } of view.visibleRanges) {
    for (let pos = from; pos <= to;) {
      const line = view.state.doc.lineAt(pos);
      decorations.push(autoDirection.range(line.from));
      pos = line.to + 1;
    }
  }
  return Decoration.set(decorations, true);
}

export const lineDirection = [
  EditorView.perLineTextDirection.of(true),
  ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.decorations = directionDecorations(view);
      }
      update(update) {
        if (update.docChanged || update.viewportChanged)
          this.decorations = directionDecorations(update.view);
      }
    },
    { decorations: (plugin) => plugin.decorations },
  ),
];

function build(view) {
  const active = activeLines(view.state, view.hasFocus);
  const parts = view.visibleRanges.map(({ from, to }) =>
    previewDecorations(view.state, { active, from, to }),
  );
  if (parts.length === 1) return parts[0];
  // Ranges don't overlap, so their decorations can simply be joined
  const all = [];
  for (const set of parts) {
    for (let cursor = set.iter(); cursor.value; cursor.next()) {
      all.push(cursor.value.range(cursor.from, cursor.to));
    }
  }
  return Decoration.set(all, true);
}

const livePreviewPlugin = ViewPlugin.fromClass(
  class {
    constructor(view) {
      this.decorations = build(view);
      this.waiting = false;
    }
    update(update) {
      // Restyling while a phone keyboard composes a word moves the cursor,
      // so the styling waits until the word is finished
      if (update.view.composing) {
        this.decorations = this.decorations.map(update.changes);
        this.waiting = true;
        return;
      }
      if (
        this.waiting ||
        update.docChanged ||
        update.selectionSet ||
        update.viewportChanged ||
        update.focusChanged ||
        update.transactions.some((tr) => tr.reconfigured)
      ) {
        this.waiting = false;
        this.decorations = build(update.view);
      }
    }
  },
  {
    decorations: (plugin) => plugin.decorations,
    eventHandlers: {
      mousedown(event, view) {
        const target = event.target;
        // A ticked box changes "[ ]" to "[x]" in the text
        if (target instanceof HTMLInputElement && target.dataset.taskPos) {
          const pos = Number(target.dataset.taskPos);
          const mark = view.state.doc.sliceString(pos, pos + 3);
          const next = /x/i.test(mark) ? "[ ]" : "[x]";
          view.dispatch({ changes: { from: pos, to: pos + 3, insert: next } });
          event.preventDefault();
          return true;
        }
        // Ctrl or Cmd and a click opens a link, as in other editors
        const link = target instanceof Element && target.closest("[data-href]");
        if (link && (event.metaKey || event.ctrlKey)) {
          window.open(link.dataset.href, "_blank", "noopener,noreferrer");
          event.preventDefault();
          return true;
        }
        return false;
      },
    },
  },
);

/** Live preview, which the Plain text switch turns off */
export const livePreview = new Compartment();
export const livePreviewOn = [livePreviewPlugin];
