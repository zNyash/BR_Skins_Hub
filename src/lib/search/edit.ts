import { tokenAt, tokenize } from "./parse";

/** `insertCaret`: where the caret lands inside `insert` (default: its end), e.g. inside `over()`. */
export function replaceToken(
	text: string,
	caret: number,
	insert: string,
	insertCaret = insert.length
): { text: string; caret: number } {
	const { start, end } = tokenAt(text, caret);
	return { text: text.slice(0, start) + insert + text.slice(end), caret: start + insertCaret };
}

/**
 * Tab on a finished filter: closes an open `(` (as in `over(10`), then adds the space that starts
 * the next word, unless one is already there. The caret lands after that space.
 */
export function finishToken(
	text: string,
	start: number,
	end: number
): { text: string; caret: number } {
	const raw = text.slice(start, end);
	const close = !raw.includes('"') && raw.includes("(") && !raw.endsWith(")") ? ")" : "";
	const space = /\s/.test(text[end] ?? "") ? "" : " ";
	return {
		text: text.slice(0, end) + close + space + text.slice(end),
		caret: end + close.length + 1
	};
}

type Pair = { negated: boolean; key: string; rest: string };

function samePair(a: Pair, b: Pair): boolean {
	return (
		a.negated === b.negated &&
		a.key.toLowerCase() === b.key.toLowerCase() &&
		a.rest.toLowerCase() === b.rest.toLowerCase()
	);
}

function asPair(token: string): Pair | undefined {
	const [t] = tokenize(token);
	return t?.kind === "pair" ? t : undefined;
}

/** Spans of the pairs in `text` equal to any of `tokens` (`-` and `!` both negate; case ignored). */
function spansOf(text: string, tokens: readonly string[]) {
	const wanted = tokens.map(asPair).filter((p) => p !== undefined);
	return tokenize(text).filter((t) => t.kind === "pair" && wanted.some((w) => samePair(t, w)));
}

/** Whether `text` holds the filter `token`, e.g. a chip's `!has:setup`. */
export function hasToken(text: string, token: string): boolean {
	return spansOf(text, [token]).length > 0;
}

function removeSpans(text: string, spans: readonly { start: number; end: number }[]): string {
	let out = text;
	for (let i = spans.length - 1; i >= 0; i--) {
		let { start, end } = spans[i];
		if (/\s/.test(out[end] ?? "")) end++;
		else if (start > 0 && /\s/.test(out[start - 1])) start--;
		out = out.slice(0, start) + out.slice(end);
	}
	return out;
}

/**
 * A chip click: removes `token` when the query holds it; otherwise removes the `exclusive`
 * tokens (the chip's rivals) and adds `token` at the end.
 */
export function toggleToken(
	text: string,
	token: string,
	exclusive: readonly string[] = []
): string {
	const own = spansOf(text, [token]);
	if (own.length > 0) return removeSpans(text, own);
	const rest = removeSpans(text, spansOf(text, exclusive)).trimEnd();
	return rest ? `${rest} ${token}` : token;
}
