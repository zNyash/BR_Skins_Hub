import type { Dir, Filter, ListConfig, Op, ParsedQuery, Token, TokenState } from "./types";

const PAIR = /^(-?)([a-z][a-z-]*):(>=|<=|>|<)?(.*)$/is;
const KEY_PREFIX = /^-?([a-z][a-z-]*):/i;

/** Word spans: whitespace separates, a `"` toggles quoting until the next `"` or the end. */
function spans(text: string): [number, number][] {
	const out: [number, number][] = [];
	let start = -1;
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (c === '"') {
			quoted = !quoted;
			if (start === -1) start = i;
		} else if (/\s/.test(c) && !quoted) {
			if (start !== -1) out.push([start, i]);
			start = -1;
		} else if (start === -1) {
			start = i;
		}
	}
	if (start !== -1) out.push([start, text.length]);
	return out;
}

export function tokenize(text: string): Token[] {
	const tokens: Token[] = [];
	for (const [start, end] of spans(text)) {
		const raw = text.slice(start, end);
		const match = PAIR.exec(raw);
		if (match) {
			tokens.push({
				kind: "pair",
				start,
				end,
				negated: match[1] === "-",
				key: match[2],
				op: (match[3] ?? ":") as Op,
				value: match[4].replaceAll('"', "")
			});
			continue;
		}
		const value = raw.replaceAll('"', "");
		if (value) tokens.push({ kind: "text", start, end, value });
	}
	return tokens;
}

export function tokenAt(
	text: string,
	caret: number
): { start: number; end: number; raw: string; part: "key" | "value"; key?: string } {
	const span = spans(text).find(([s, e]) => s <= caret && caret <= e);
	if (!span) return { start: caret, end: caret, raw: "", part: "key" };
	const [start, end] = span;
	const raw = text.slice(start, end);
	const prefix = KEY_PREFIX.exec(raw);
	if (prefix && caret >= start + prefix[0].length) {
		return { start, end, raw, part: "value", key: prefix[1].toLowerCase() };
	}
	return { start, end, raw, part: "key" };
}

/** Local-time range for `YYYY`, `YYYY-MM` or `YYYY-MM-DD`; end is exclusive. */
export function dateRange(value: string): [start: number, end: number] | null {
	const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
	if (!m) return null;
	const year = Number(m[1]);
	if (year < 100) return null;
	const month = m[2] ? Number(m[2]) : undefined;
	const day = m[3] ? Number(m[3]) : undefined;
	if (month !== undefined && (month < 1 || month > 12)) return null;
	if (day !== undefined) {
		const check = new Date(year, month! - 1, day);
		if (check.getMonth() !== month! - 1 || check.getDate() !== day) return null;
		return [check.getTime(), new Date(year, month! - 1, day + 1).getTime()];
	}
	if (month !== undefined) {
		return [new Date(year, month - 1, 1).getTime(), new Date(year, month, 1).getTime()];
	}
	return [new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime()];
}

export function parseQuery<T, C>(text: string, config: ListConfig<T, C>): ParsedQuery<T, C> {
	const defaultSort = config.sorts.find((s) => s.key === config.defaultSort) ?? config.sorts[0];
	let sort: { key: string; dir: Dir } = { key: defaultSort.key, dir: defaultSort.dir };
	const filters: Filter<T, C>[] = [];
	const words: string[] = [];
	const states: TokenState[] = [];

	for (const token of tokenize(text)) {
		const { start, end } = token;
		if (token.kind === "text") {
			words.push(token.value);
			states.push({ start, end, status: "text" });
			continue;
		}
		const key = token.key.toLowerCase();
		const value = token.value.toLowerCase();

		if (key === "sort") {
			const found = findSort(config, value);
			if (found && !token.negated && token.op === ":") {
				sort = found;
				states.push({ start, end, status: "filter" });
			} else {
				states.push({ start, end, status: "invalid" });
			}
			continue;
		}

		const field = config.fields.find((f) => f.key.toLowerCase() === key);
		if (!field) {
			words.push(text.slice(start, end));
			states.push({ start, end, status: "text" });
			continue;
		}

		let canonical: string | undefined;
		if (field.kind === "enum") {
			canonical =
				token.op === ":"
					? field.values.find((v) => v.value.toLowerCase() === value)?.value
					: undefined;
		} else if (field.kind === "date") {
			canonical = dateRange(token.value) ? token.value : undefined;
		} else if (field.kind === "number") {
			canonical = /^-?\d+(\.\d+)?$/.test(token.value) ? token.value : undefined;
		} else {
			canonical = token.op === ":" ? token.value || undefined : undefined;
		}

		if (canonical === undefined) {
			states.push({ start, end, status: "invalid" });
			continue;
		}
		filters.push({ field, op: token.op, value: canonical, negated: token.negated });
		states.push({ start, end, status: "filter" });
	}

	return { text: words.join(" "), filters, sort, tokens: states };
}

function findSort<T, C>(
	config: ListConfig<T, C>,
	value: string
): { key: string; dir: Dir } | undefined {
	const exact = config.sorts.find((s) => s.key.toLowerCase() === value);
	if (exact) return { key: exact.key, dir: exact.dir };
	const m = /^(.+)-(asc|desc)$/.exec(value);
	if (!m) return undefined;
	const base = config.sorts.find((s) => s.key.toLowerCase() === m[1]);
	return base ? { key: base.key, dir: m[2] as Dir } : undefined;
}
