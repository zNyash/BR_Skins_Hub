// Enter between `[tag]|[/tag]` opens an indented line for the content, as editors do with brackets.

import type { KeyBinding } from "@codemirror/view";

const INDENT = "    ";
const OPEN_AT_END = /\[([a-z*]+)(?:[= ][^\]]*)?\]$/i;
const CLOSE_AT_START = /^\[\/([a-z*]+)\]/i;

/** What to insert at the cursor, and where the cursor lands in it; null when it isn't between a
 *  tag and its own close. `indent` is the opening line's leading whitespace. */
export function splitBetweenTags(
	before: string,
	after: string,
	indent: string
): { insert: string; cursor: number } | null {
	const open = before.match(OPEN_AT_END)?.[1];
	const close = after.match(CLOSE_AT_START)?.[1];
	if (!open || !close || open.toLowerCase() !== close.toLowerCase()) return null;
	const inner = `\n${indent}${INDENT}`;
	return { insert: `${inner}\n${indent}`, cursor: inner.length };
}

export const enterBetweenTags: KeyBinding = {
	key: "Enter",
	run(view) {
		const { state } = view;
		const sel = state.selection.main;
		if (!sel.empty) return false;
		const line = state.doc.lineAt(sel.head);
		const split = splitBetweenTags(
			line.text.slice(0, sel.head - line.from),
			line.text.slice(sel.head - line.from),
			line.text.match(/^\s*/)![0]
		);
		if (!split) return false;
		view.dispatch({
			changes: { from: sel.head, insert: split.insert },
			selection: { anchor: sel.head + split.cursor },
			scrollIntoView: true,
			userEvent: "input"
		});
		return true;
	}
};
