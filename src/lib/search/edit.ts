import { tokenAt, tokenize } from "./parse";

export function replaceToken(
	text: string,
	caret: number,
	insert: string
): { text: string; caret: number } {
	const { start, end } = tokenAt(text, caret);
	return { text: text.slice(0, start) + insert + text.slice(end), caret: start + insert.length };
}

/** The non-negated `key:` tokens: the ones a chip stands for (`-key:x` is left alone). */
function chipTokens(text: string, key: string) {
	return tokenize(text).filter(
		(t) => t.kind === "pair" && !t.negated && t.key.toLowerCase() === key
	);
}

/** The value of the single plain `key:` token, or null when absent, repeated or unknown. */
export function chipValue(text: string, key: string, values: readonly string[]): string | null {
	const tokens = chipTokens(text, key);
	if (tokens.length !== 1) return null;
	const [token] = tokens;
	if (token.kind !== "pair" || token.op !== ":") return null;
	const value = token.value.toLowerCase();
	return values.find((v) => v.toLowerCase() === value) ?? null;
}

/** Replaces every non-negated `key:` token with one `key:value` (or removes them when null). */
export function setChip(text: string, key: string, value: string | null): string {
	const tokens = chipTokens(text, key);
	if (tokens.length === 0) {
		if (value === null) return text;
		return text.trim() ? `${text.trimEnd()} ${key}:${value}` : `${key}:${value}`;
	}
	let out = text;
	for (let i = tokens.length - 1; i >= 0; i--) {
		let { start, end } = tokens[i];
		if (i === 0 && value !== null) {
			out = out.slice(0, start) + `${key}:${value}` + out.slice(end);
			continue;
		}
		// Drop one neighbouring space so removal doesn't leave a gap.
		if (/\s/.test(out[end] ?? "")) end++;
		else if (start > 0 && /\s/.test(out[start - 1])) start--;
		out = out.slice(0, start) + out.slice(end);
	}
	return out;
}
