import { screen } from "@testing-library/react";
import { EditorView } from "@codemirror/view";

/** The article text box of the editor */
export const textBox = () =>
  screen.getByRole("textbox", { name: "Article text" });

/** The editor behind the text box, to read and place the cursor */
export const textEditor = () =>
  EditorView.findFromDOM(textBox().closest(".cm-editor"));

/** The markdown in the editor, as it will be saved */
export const articleText = () => textEditor().state.doc.toString();

/**
 * Types at the end of the article text. jsdom can't lay out the editor, so
 * fast keystrokes would get lost there; the text goes in as typed input instead.
 */
export async function typeInText(user, text) {
  const editor = textEditor();
  await user.click(textBox());
  const end = editor.state.doc.length;
  editor.dispatch({
    changes: { from: end, insert: text },
    selection: { anchor: end + text.length },
    userEvent: "input.type",
  });
}
