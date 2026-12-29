import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Image,
  Italic,
  Link,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Quote,
  SquareCode,
  Strikethrough,
  Table,
} from "lucide-react";
import {
  insertCodeBlock,
  insertDivider,
  insertLink,
  insertTable,
  run,
  setLineStart,
  toggleInline,
} from "@/lib/liveMarkdown/commands";
import { cn } from "@/lib/utils";

const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform);
const mod = isMac ? "Cmd" : "Ctrl";

/** Every button only types markdown, the same as writing it by hand */
const FORMATS = [
  {
    id: "h2",
    label: "Heading",
    icon: Heading2,
    command: run(setLineStart, "h2"),
  },
  {
    id: "h3",
    label: "Small heading",
    icon: Heading3,
    command: run(setLineStart, "h3"),
  },
  {
    id: "bold",
    label: "Bold",
    keys: `${mod}+B`,
    icon: Bold,
    command: run(toggleInline, "**"),
  },
  {
    id: "italic",
    label: "Italic",
    keys: `${mod}+I`,
    icon: Italic,
    command: run(toggleInline, "_"),
  },
  {
    id: "strike",
    label: "Strikethrough",
    keys: `${mod}+Shift+X`,
    icon: Strikethrough,
    command: run(toggleInline, "~~"),
  },
  {
    id: "link",
    label: "Link",
    keys: `${mod}+K`,
    icon: Link,
    command: run(insertLink),
  },
  {
    id: "quote",
    label: "Quote",
    icon: Quote,
    command: run(setLineStart, "quote"),
  },
  {
    id: "bullet",
    label: "Bulleted list",
    keys: `${mod}+Shift+8`,
    icon: List,
    command: run(setLineStart, "bullet"),
  },
  {
    id: "number",
    label: "Numbered list",
    keys: `${mod}+Shift+7`,
    icon: ListOrdered,
    command: run(setLineStart, "number"),
  },
  {
    id: "task",
    label: "Task list",
    keys: `${mod}+Shift+9`,
    icon: ListChecks,
    command: run(setLineStart, "task"),
  },
  {
    id: "code",
    label: "Code",
    keys: `${mod}+E`,
    icon: Code,
    command: run(toggleInline, "`"),
  },
  {
    id: "codeblock",
    label: "Code block",
    icon: SquareCode,
    command: run(insertCodeBlock),
  },
  { id: "table", label: "Table", icon: Table, command: run(insertTable) },
  { id: "divider", label: "Divider", icon: Minus, command: run(insertDivider) },
  {
    id: "image",
    label: "Image from a web address",
    icon: Image,
    command: run(insertLink, true),
  },
];

/**
 * The formatting bar above the article text. On phones it scrolls sideways,
 * and while the keyboard is open it rides just above it.
 */
function FormatBar({
  getView,
  dir,
  plain,
  onPlainChange,
  keyboardInset = null,
  className,
}) {
  const floating = keyboardInset !== null;
  return (
    <div
      role="toolbar"
      dir={dir}
      aria-label="Formatting"
      className={cn(
        "flex items-center gap-0.5 border-y-2 border-foreground bg-background py-1",
        floating ? "fixed inset-x-0 z-40 border-x-0 px-2" : "sticky top-0 z-10",
        className,
      )}
      style={floating ? { bottom: keyboardInset } : undefined}
    >
      <div className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
        {FORMATS.map(({ id, label, keys, icon, command }) => {
          const Icon = icon;
          return (
            <button
              key={id}
              type="button"
              aria-label={label}
              title={keys ? `${label} (${keys})` : label}
              // Keeps the text's selection while the button is pressed
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                const view = getView();
                if (view) command(view);
              }}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Icon className="size-[18px]" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <button
        type="button"
        aria-pressed={plain}
        onClick={() => onPlainChange(!plain)}
        className="ms-1 h-8 shrink-0 rounded-full border-2 border-foreground px-3 text-xs font-semibold aria-pressed:bg-foreground aria-pressed:text-background"
      >
        Plain text
      </button>
    </div>
  );
}

export default FormatBar;
