import type {
	Compare,
	Dir,
	Field,
	Filter,
	HasThing,
	ListConfig,
	ParsedQuery,
	Token,
	TokenState
} from "./types";

const PAIR = /^([-!]?)([a-z][a-z-]*):(.*)$/is;
const KEY_PREFIX = /^[-!]?([a-z][a-z-]*):/i;
const NUMBER = /^-?\d+(\.\d+)?$/;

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
			const rest = match[3];
			const quoted = rest.includes('"');
			const paren = quoted ? -1 : rest.indexOf("(");
			const head = paren === -1 ? rest : rest.slice(0, paren);
			tokens.push({
				kind: "pair",
				start,
				end,
				negated: match[1] !== "",
				key: match[2],
				rest: rest.replaceAll('"', ""),
				segments: quoted ? [] : head.split(":"),
				arg: paren === -1 ? undefined : rest.slice(paren + 1).replace(/\)$/, "")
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
): { start: number; end: number; raw: string; part: "key" | "value" | "arg"; key?: string } {
	const span = spans(text).find(([s, e]) => s <= caret && caret <= e);
	if (!span) return { start: caret, end: caret, raw: "", part: "key" };
	const [start, end] = span;
	const raw = text.slice(start, end);
	const prefix = KEY_PREFIX.exec(raw);
	if (prefix && caret >= start + prefix[0].length) {
		const key = prefix[1].toLowerCase();
		const paren = raw.includes('"') ? -1 : raw.indexOf("(");
		const part = paren !== -1 && caret > start + paren ? "arg" : "value";
		return { start, end, raw, part, key };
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

const DAY_MS = 86_400_000;

/** `30d` or `2w`: that many days or weeks before `now`; null for anything else. */
export function relativeDate(value: string, now: number): number | null {
	const m = /^(\d+)([dw])$/i.exec(value);
	if (!m) return null;
	const n = Number(m[1]);
	if (n < 1) return null;
	return now - n * (m[2].toLowerCase() === "w" ? 7 : 1) * DAY_MS;
}

type Pair = Extract<Token, { kind: "pair" }>;
/** What one pair means for its field: a filter, half-typed, or not understood. */
type Reading = { op: Compare; value: string; count?: number } | "pending" | "invalid";

const DATE_WORDS: readonly Compare[] = ["before", "after"];
const NUMBER_WORDS: readonly Compare[] = ["over", "under"];

/** `key:value` or `key:word(value)`, for date and number fields. */
function readCompare(
	token: Pair,
	words: readonly Compare[],
	valid: (v: string) => boolean
): Reading {
	if (token.arg === undefined)
		return valid(token.rest) ? { op: "eq", value: token.rest } : "invalid";
	const word = token.segments[0]?.toLowerCase() as Compare;
	if (token.segments.length !== 1 || !words.includes(word)) return "invalid";
	const arg = token.arg.trim();
	if (!arg) return "pending";
	return valid(arg) ? { op: word, value: arg } : "invalid";
}

function readHas<T, C>(token: Pair, things: readonly HasThing<T, C>[]): Reading {
	const [thingKey, kindKey, ...extra] = token.segments.map((s) => s.toLowerCase());
	const thing = things.find((t) => t.value === thingKey);
	if (!thing || extra.length) return "invalid";
	// `has:setup:` with nothing after the colon yet: a kind is on its way.
	if (kindKey === "" && thing.kinds && token.arg === undefined) return "pending";
	const kind = kindKey === undefined ? undefined : thing.kinds?.find((k) => k.value === kindKey);
	if (kindKey !== undefined && !kind) return "invalid";
	const value = kind ? `${thing.value}:${kind.value}` : thing.value;
	if (token.arg === undefined) return { op: "eq", value };
	if (!thing.count || kind) return "invalid";
	const arg = token.arg.trim();
	if (!arg) return "pending";
	return /^\d+$/.test(arg) ? { op: "eq", value, count: Number(arg) } : "invalid";
}

function read<T, C>(token: Pair, field: Field<T, C>): Reading {
	if (field.kind === "date")
		return readCompare(
			token,
			DATE_WORDS,
			(v) => dateRange(v) !== null || relativeDate(v, 0) !== null
		);
	if (field.kind === "number") return readCompare(token, NUMBER_WORDS, (v) => NUMBER.test(v));
	if (field.kind === "has") return readHas(token, field.things);
	if (field.kind === "enum") {
		const value = field.values.find(
			(v) => v.value.toLowerCase() === token.rest.toLowerCase()
		)?.value;
		return value === undefined ? "invalid" : { op: "eq", value };
	}
	// Text values are literal, colons and parentheses included.
	return token.rest ? { op: "eq", value: token.rest } : "invalid";
}

export function parseQuery<T, C>(text: string, config: ListConfig<T, C>): ParsedQuery<T, C> {
	const defaultSort = config.sorts.find((s) => s.key === config.defaultSort) ?? config.sorts[0];
	let sort: { key: string; dir: Dir } = { key: defaultSort.key, dir: defaultSort.dir };
	let sorted = false;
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

		if (key === "sort") {
			const found =
				token.arg === undefined ? findSort(config, token.rest.toLowerCase()) : undefined;
			if (found && !token.negated) {
				sort = found;
				sorted = true;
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

		const reading = read(token, field);
		if (typeof reading === "string") {
			states.push({ start, end, status: reading });
			continue;
		}
		filters.push({ field, negated: token.negated, ...reading });
		states.push({ start, end, status: "filter" });
	}

	return { text: words.join(" "), filters, sort, sorted, tokens: states };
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
