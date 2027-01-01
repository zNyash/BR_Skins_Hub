// Reads and edits the text of a dictionary file (src/lib/i18n/dict) without touching the rest of it.
// Publishing runs on Vercel, where `bun fmt` isn't available, so edited lines are written the way it
// would; the tests compare against the real files.

const STRING = String.raw`"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'`;
/** `"key": "text"` in Portuguese files, `"key": { text: "text"` in English ones. */
const LINE = new RegExp(String.raw`^\t"([^"\n]+)":(\s+\{\s+text:)?\s+(${STRING})`, "gm");

const PRINT_WIDTH = 100;
const TAB_WIDTH = 2;

const ESCAPES: Record<string, string> = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f" };

function parseString(literal: string): string {
	return literal
		.slice(1, -1)
		.replace(/\\(?:u([0-9a-fA-F]{4})|(.))/g, (_whole, code: string | undefined, char: string) =>
			code ? String.fromCharCode(parseInt(code, 16)) : (ESCAPES[char] ?? char)
		);
}

/** Double quotes, unless the text has more of those than single ones. */
function printString(text: string): string {
	const doubles = text.split('"').length;
	const singles = text.split("'").length;
	// JSON escapes line breaks, backslashes and control characters the same way.
	const escaped = JSON.stringify(text);
	if (doubles <= singles) return escaped;
	return `'${escaped.slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")}'`;
}

/** Every line of an en or pt file: key to text. */
export function readLines(source: string): Map<string, string> {
	return new Map([...source.matchAll(LINE)].map((m) => [m[1], parseString(m[3])]));
}

/** The file with one line's text replaced, or null when it doesn't have the line. */
export function replaceLine(source: string, key: string, text: string): string | null {
	const match = [...source.matchAll(LINE)].find((m) => m[1] === key);
	if (!match) return null;
	const [whole, , englishStart] = match;
	const after = match.index + whole.length;
	const literal = printString(text);
	const comma = source[after] === "," ? 1 : 0;

	let line: string;
	if (englishStart) {
		line = `\t"${key}":${englishStart} ${literal}`;
	} else {
		const oneLine = `\t"${key}": ${literal}`;
		const width = oneLine.length + TAB_WIDTH - 1 + comma;
		line = width > PRINT_WIDTH ? `\t"${key}":\n\t\t${literal}` : oneLine;
	}
	return source.slice(0, match.index) + line + source.slice(after);
}
