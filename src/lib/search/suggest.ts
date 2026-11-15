import { apply } from "./apply";
import { resolve, tokenAt } from "./parse";
import type { ListConfig } from "./types";

export type Suggestion =
	| { kind: "filter"; label: string; insert: string }
	| { kind: "hint"; label: string };

const FIELD_LABELS: Record<string, string> = {
	date: "date",
	number: "number",
	text: "text",
	enum: "choice"
};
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
		? apply(items, resolve(text, config), config, ctx).slice(0, MAX_ITEMS)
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
			out.push({ kind: "filter", label: "order results", insert: "sort:" });
		}
		for (const f of config.fields) {
			if (!f.key.toLowerCase().startsWith(prefix)) continue;
			out.push({ kind: "filter", label: FIELD_LABELS[f.kind], insert: `${neg}${f.key}:` });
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
			out.push({
				kind: "filter",
				label: `${s.label}, ${s.dir === "asc" ? "ascending" : "descending"}`,
				insert: `sort:${s.key}`
			});
			out.push({
				kind: "filter",
				label: `${s.label}, ${opposite === "asc" ? "ascending" : "descending"}`,
				insert: `sort:${s.key}-${opposite}`
			});
		}
		return out;
	}

	const field = config.fields.find((f) => f.key.toLowerCase() === key);
	if (!field) return [];
	if (field.kind === "date") {
		return [
			{ kind: "hint", label: "year, month or day: 2026, 2026-10, 2026-10-31 (also > < >= <=)" }
		];
	}
	if (field.kind === "number") {
		return [{ kind: "hint", label: "a number (also > < >= <=)" }];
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
	return [...seen]
		.slice(0, MAX_VALUES)
		.map((v) => ({ kind: "filter", label: v, insert: `${neg}${field.key}:${quote(v)}` }));
}
