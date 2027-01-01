// An osu! userpage, ready for our renderer. osu! turns every newline into a line break, while we drop
// the whitespace around block tags, so the empty lines osu! would show there become `[br]`.

import { BLOCK_TAGS } from "./tree";

const TAG_AT_END = /\[(\/?)([a-z*]+)(?:[= ][^\]\n]*)?\]$/i;
const TAG_AT_START = /^\[(\/?)([a-z*]+)(?:[= ][^\]\n]*)?\]/i;
const LINE_BREAKS = /\n\s*/g;
const CODE_OPEN = /\[code(?=[\]= \t])/gi;
const CODE_CLOSE = /\[\/code\]/gi;
const TAG_END = /[\]\n]/g;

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

/** The first match at or after `from`. */
function findFrom(pattern: RegExp, text: string, from: number): RegExpExecArray | null {
	pattern.lastIndex = from;
	return pattern.exec(text);
}

// Searches step by step: one regex for a whole block starts over at every unclosed tag, which took
// seconds on a full page of them.
function codeBlocks(text: string): { start: number; end: number }[] {
	const blocks = [];
	let from = 0;
	while (true) {
		const open = findFrom(CODE_OPEN, text, from);
		const openEnd = open && findFrom(TAG_END, text, CODE_OPEN.lastIndex);
		if (!openEnd) return blocks;
		from = TAG_END.lastIndex;
		if (openEnd[0] === "\n") continue;
		if (!findFrom(CODE_CLOSE, text, from)) return blocks;
		from = CODE_CLOSE.lastIndex;
		blocks.push({ start: open.index, end: from });
	}
}

/** The tag that ends right before `end`, if there is one. */
function tagBefore(text: string, end: number): RegExpMatchArray | null {
	if (text[end - 1] !== "]") return null;
	const tagStart = Math.max(text.lastIndexOf("]", end - 2), text.lastIndexOf("\n", end - 2)) + 1;
	return text.slice(tagStart, end).match(TAG_AT_END);
}

function beforeSpaces(text: string, index: number): number {
	while (text[index - 1] === " " || text[index - 1] === "\t") index--;
	return index;
}

export function osuPageToBio(input: string): string {
	const raw = input.replace(/\r\n?/g, "\n");
	const code = codeBlocks(raw);
	const inCode = (i: number) => code.some(({ start, end }) => i > start && i < end);
	let out = "";
	let last = 0;
	for (const m of raw.matchAll(LINE_BREAKS)) {
		const start = beforeSpaces(raw, m.index);
		const end = m.index + m[0].length;
		if (start === 0 || end === raw.length || inCode(start)) continue;
		const left = side(tagBefore(raw, start), "close");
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
