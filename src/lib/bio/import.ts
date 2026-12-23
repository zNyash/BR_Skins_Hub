// An osu! userpage, ready for our renderer. osu! turns every newline into a line break, while we drop
// the whitespace around block tags, so the empty lines osu! would show there become `[br]`.

import { BLOCK_TAGS } from "./tree";

const TAG_AT_END = /\[(\/?)([a-z*]+)(?:[= ][^\]\n]*)?\]$/i;
const TAG_AT_START = /^\[(\/?)([a-z*]+)(?:[= ][^\]\n]*)?\]/i;
const RUN = /[ \t]*\n\s*/g;
const CODE = /\[code(?=[\]= \t])[^\]\n]*\][\s\S]*?\[\/code\]/gi;

/** A block ending or starting next to the run, text, or the edge of a block's content (skipped). */
type Side = "block" | "text" | "edge";

function side(m: RegExpMatchArray | null, outer: "close" | "open"): Side {
	if (!m || !BLOCK_TAGS.has(m[2].toLowerCase())) return "text";
	const isClose = m[1] === "/";
	return (outer === "close") === isClose ? "block" : "edge";
}

/** How many empty lines osu! shows for a run of `newlines` line breaks between these sides. Its
 *  `<br>`s sit next to block elements, where a `<br>` right after text only ends that line. */
function osuEmptyLines(left: Side, newlines: number): number {
	return left === "text" ? newlines - 1 : newlines;
}

export function osuPageToBio(raw: string): string {
	const code = [...raw.matchAll(CODE)].map((m) => [m.index, m.index + m[0].length]);
	const inCode = (i: number) => code.some(([a, b]) => i > a && i < b);
	let out = "";
	let last = 0;
	for (const m of raw.matchAll(RUN)) {
		const start = m.index;
		const end = start + m[0].length;
		if (start === 0 || end === raw.length || inCode(start)) continue;
		const left = side(raw.slice(0, start).match(TAG_AT_END), "close");
		const right = side(raw.slice(end).match(TAG_AT_START), "open");
		if (left === "edge" || right === "edge" || (left === "text" && right === "text")) continue;
		const empty = osuEmptyLines(left, m[0].split("\n").length - 1);
		let replacement: string;
		if (left === "text") {
			// A trailing `[br]` only ends the line, so one more than the empty lines.
			if (empty <= 0) continue;
			replacement = "[br]".repeat(empty + 1) + "\n";
		} else if (right === "text") replacement = "\n" + "[br]".repeat(empty);
		else replacement = "\n" + "[br]".repeat(empty) + "\n";
		out += raw.slice(last, start) + replacement;
		last = end;
	}
	return out + raw.slice(last);
}
