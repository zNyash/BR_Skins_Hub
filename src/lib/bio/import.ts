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

/** How many empty lines osu! shows for a run of `newlines` line breaks next to a block. After text,
 *  the first `<br>` only ends that line; after a closing block tag, osu! drops the first newline. */
const osuEmptyLines = (newlines: number) => newlines - 1;

export function osuPageToBio(input: string): string {
	const raw = input.replace(/\r\n?/g, "\n");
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
		const empty = osuEmptyLines(m[0].split("\n").length - 1);
		if (empty <= 0) continue;
		let replacement: string;
		// After text, a trailing `[br]` only ends the line, so one more than the empty lines.
		if (left === "text") replacement = "[br]".repeat(empty + 1) + "\n";
		else if (right === "text") replacement = "\n" + "[br]".repeat(empty);
		else replacement = "\n" + "[br]".repeat(empty) + "\n";
		out += raw.slice(last, start) + replacement;
		last = end;
	}
	return out + raw.slice(last);
}
