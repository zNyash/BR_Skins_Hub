// BBCode highlighting for the description editor. A line-based stream parser: good enough to color
// what's typed, while the real parser (tree.ts) decides what renders.

import {
	HighlightStyle,
	StreamLanguage,
	StringStream,
	syntaxHighlighting
} from "@codemirror/language";
import { tags } from "@lezer/highlight";

/** Every tag the renderer knows. Anything else stays plain text, as it renders. */
export const KNOWN_TAGS: ReadonlySet<string> = new Set([
	"b",
	"i",
	"u",
	"s",
	"strike",
	"color",
	"size",
	"centre",
	"left",
	"right",
	"url",
	"email",
	"profile",
	"img",
	"imagemap",
	"box",
	"spoilerbox",
	"spoiler",
	"code",
	"c",
	"list",
	"*",
	"heading",
	"notice",
	"title",
	"quote",
	"youtube",
	"audio",
	"button",
	"icon",
	"br"
]);
/** Content is literal text up to the closing tag. */
const RAW_TAGS = new Set(["code", "c", "imagemap"]);

type State = {
	/** Inside `[...]`: "name" before the tag name, "attrs" after it. */
	tag: null | "name" | "attrs";
	/** The next word is a value (after `=`). */
	value: boolean;
	/** Inside a raw tag, waiting for its close. */
	raw: string | null;
};

/** At `[`: the tag name (lowercased) when a known tag starts here, else null. */
function tagAhead(stream: StringStream): { name: string; close: boolean } | null {
	const m = stream.string.slice(stream.pos).match(/^\[(\/?)([a-z*]+)(?=[\]= \t])/i);
	if (!m) return null;
	const name = m[2];
	if (name.toLowerCase() === "br" && name !== "br") return null;
	if (!KNOWN_TAGS.has(name.toLowerCase())) return null;
	// The bracket has to close on this line, or it's just text.
	if (!stream.string.slice(stream.pos).includes("]")) return null;
	return { name: name.toLowerCase(), close: m[1] === "/" };
}

const parser = {
	name: "bbcode",
	startState: (): State => ({ tag: null, value: false, raw: null }),
	copyState: (s: State): State => ({ ...s }),
	token(stream: StringStream, state: State): string | null {
		if (state.tag === "name") {
			stream.match(/^[a-z*]+/i);
			state.tag = "attrs";
			return "tagName";
		}
		if (state.tag === "attrs") {
			if (stream.eat("]")) {
				state.tag = null;
				state.value = false;
				return "bracket";
			}
			if (stream.eat("=")) {
				state.value = true;
				return "operator";
			}
			if (state.value) {
				state.value = false;
				if (stream.match(/^"[^"]*"?/) || stream.match(/^[^\s\]]+/)) return "attributeValue";
			}
			if (stream.eatSpace()) return null;
			if (stream.match(/^[a-z][a-z0-9-]*(?==)/i)) return "attributeName";
			stream.next();
			return null;
		}

		if (stream.peek() === "[") {
			const ahead = tagAhead(stream);
			if (ahead && (!state.raw || (ahead.close && ahead.name === state.raw))) {
				stream.next();
				if (ahead.close) {
					stream.next();
					state.raw = null;
				} else if (RAW_TAGS.has(ahead.name)) state.raw = ahead.name;
				state.tag = "name";
				return "bracket";
			}
		}
		// Plain text: up to the next `[` that might start a tag.
		stream.next();
		while (!stream.eol() && stream.peek() !== "[") stream.next();
		return null;
	}
};

export const bbcode = StreamLanguage.define(parser);

export const bbcodeHighlight = syntaxHighlighting(
	HighlightStyle.define([
		{ tag: tags.bracket, color: "var(--text-muted)" },
		{ tag: tags.operator, color: "var(--text-muted)" },
		{ tag: tags.tagName, color: "var(--accent-color)" },
		{
			tag: tags.attributeName,
			color: "oklch(from var(--accent-color) l calc(c * 0.7) calc(h + 260))"
		},
		{ tag: tags.attributeValue, color: "var(--success)" }
	])
);

/** The tokens of a text, with adjacent plain text merged. For tests. */
export function tokenize(text: string): [token: string | null, text: string][] {
	const out: [string | null, string][] = [];
	const state = parser.startState();
	const push = (token: string | null, s: string) => {
		const last = out.at(-1);
		if (last && last[0] === null && token === null) last[1] += s;
		else out.push([token, s]);
	};
	text.split("\n").forEach((line, i) => {
		if (i > 0) push(null, "\n");
		const stream = new StringStream(line, 4, 4);
		while (!stream.eol()) {
			const token = parser.token(stream, state);
			push(token, stream.current());
			stream.start = stream.pos;
		}
	});
	return out;
}
