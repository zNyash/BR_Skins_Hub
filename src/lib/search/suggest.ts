import { applyQuery } from "./apply";
import { parseQuery, tokenAt } from "./parse";
import type { Dir, Field, ListConfig, Sort } from "./types";

export type Suggestion =
	| { kind: "filter"; label: string; insert: string }
	| { kind: "hint"; label: string; examples: string[] };

function describe<T, C>(f: Field<T, C>): string {
	if (f.kind === "date") return `a date, e.g. ${f.key}:>2026-10`;
	if (f.kind === "number") return `a number, e.g. ${f.key}:>100`;
	if (f.kind === "enum") return f.values.map((v) => v.value).join(", ");
	return "contains text";
}

function sortCaption<T>(s: Sort<T>, dir: Dir, isDefault: boolean): string {
	const word = s.words?.[dir] ?? (dir === "asc" ? "ascending" : "descending");
	return isDefault ? `${word} · default` : word;
}

const MAX_ITEMS = 5;
const MAX_VALUES = 8;

function quote(value: string): string {
	return /\s/.test(value) ? `"${value}"` : value;
}

export function suggest<T, C>(
	text: string,
	caret: number,
	config: ListConfig<T, C>,
	items: readonly T[],
	ctx: C
): { items: T[]; filters: Suggestion[] } {
	const matched = config.href
		? applyQuery(items, parseQuery(text, config), config, ctx).slice(0, MAX_ITEMS)
		: [];
	return { items: matched, filters: filterSuggestions(text, caret, config, items) };
}

function filterSuggestions<T, C>(
	text: string,
	caret: number,
	config: ListConfig<T, C>,
	items: readonly T[]
): Suggestion[] {
	const at = tokenAt(text, caret);
	const negated = at.raw.startsWith("-");
	const neg = negated ? "-" : "";
	const raw = negated ? at.raw.slice(1) : at.raw;

	if (at.part === "key") {
		if (raw.includes(":") || raw.includes('"')) return [];
		const prefix = raw.toLowerCase();
		const out: Suggestion[] = [];
		if (!negated && "sort".startsWith(prefix)) {
			out.push({ kind: "filter", label: "change the order", insert: "sort:" });
		}
		for (const f of config.fields) {
			if (!f.key.toLowerCase().startsWith(prefix)) continue;
			out.push({ kind: "filter", label: describe(f), insert: `${neg}${f.key}:` });
		}
		return out;
	}

	const key = at.key!;
	const colon = raw.indexOf(":");
	const value = raw
		.slice(colon + 1)
		.replace(/^(>=|<=|>|<)/, "")
		.replaceAll('"', "")
		.toLowerCase();

	if (key === "sort") {
		if (negated) return [];
		const out: Suggestion[] = [];
		for (const s of config.sorts) {
			if (!s.key.toLowerCase().includes(value)) continue;
			const opposite = s.dir === "asc" ? "desc" : "asc";
			const isDefault = s.key === config.defaultSort;
			out.push({
				kind: "filter",
				label: sortCaption(s, s.dir, isDefault),
				insert: `sort:${s.key}`
			});
			out.push({
				kind: "filter",
				label: sortCaption(s, opposite, false),
				insert: `sort:${s.key}-${opposite}`
			});
		}
		return out;
	}

	const field = config.fields.find((f) => f.key.toLowerCase() === key);
	if (!field) return [];
	if (field.kind === "date") {
		return [
			{
				kind: "hint",
				label: "A date: a year, month or day. Add > < >= <= to compare.",
				examples: ["2026-10", ">2026-10-01", "<2026"]
			}
		];
	}
	if (field.kind === "number") {
		return [
			{
				kind: "hint",
				label: "A number. Add > < >= <= to compare.",
				examples: [">100", "<10", "50"]
			}
		];
	}
	if (field.kind === "enum") {
		return field.values
			.filter((v) => v.value.toLowerCase().includes(value))
			.map((v) => ({ kind: "filter", label: v.label, insert: `${neg}${field.key}:${v.value}` }));
	}
	if (field.kind !== "text") return [];
	const seen = new Set<string>();
	for (const item of items) {
		const got = field.get(item);
		for (const v of got === undefined ? [] : typeof got === "string" ? [got] : got) {
			if (v && v.toLowerCase().includes(value)) seen.add(v);
		}
	}
	// What's typed exactly first, then values starting with it, then the rest: so Tab on a complete
	// `tag:anime` keeps `anime` rather than switching to `anime-style`.
	const rank = (v: string) => {
		const lower = v.toLowerCase();
		return lower === value ? 0 : lower.startsWith(value) ? 1 : 2;
	};
	return [...seen]
		.sort((a, b) => rank(a) - rank(b))
		.slice(0, MAX_VALUES)
		.map((v) => ({ kind: "filter", label: v, insert: `${neg}${field.key}:${quote(v)}` }));
}
