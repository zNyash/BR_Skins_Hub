import { english } from "$lib/i18n/english";
import { tokenAt } from "./parse";
import type { Dir, Field, ListConfig, Sort, Text, Translate } from "./types";

/** A config's `Text` in the visitor's language. */
export function say(t: Translate, text: Text): string {
	return typeof text === "string" ? t(text) : t(text.key, text.params);
}

/**
 * A row in the search panel. A card inserts `insert` in place of the token under the caret, then
 * puts the caret at `caret` inside it (default: the end); a `final` card completes a filter, so a
 * space follows it. A hint only explains, nothing to pick.
 */
export type Suggestion =
	| {
			kind: "card";
			label: string;
			description?: string;
			example?: string;
			insert: string;
			caret?: number;
			final?: boolean;
	  }
	| { kind: "hint"; label: string; examples: string[] };

const MAX_VALUES = 8;

const numberHint = (t: Translate): Suggestion => ({
	kind: "hint",
	label: t("public.search.number_hint"),
	examples: ["100", "5"]
});

function sortCaption<T>(t: Translate, s: Sort<T>, dir: Dir, isDefault: boolean): string {
	const word = s.words
		? say(t, s.words[dir])
		: t(dir === "asc" ? "public.search.ascending" : "public.search.descending");
	return isDefault ? t("public.search.default_sort", { order: word }) : word;
}

function quote(value: string): string {
	return /\s/.test(value) ? `"${value}"` : value;
}

/** A card for `key:word()` with the caret between the parentheses. */
function wordCard(prefix: string, word: string, description: string, example: string): Suggestion {
	const insert = `${prefix}${word}()`;
	return {
		kind: "card",
		label: `${word}(…)`,
		description,
		example,
		insert,
		caret: insert.length - 1
	};
}

/** Filter names that start with what's typed. */
function keySuggestions<T, C>(
	raw: string,
	neg: string,
	config: ListConfig<T, C>,
	t: Translate
): Suggestion[] {
	if (raw.includes(":") || raw.includes('"')) return [];
	const prefix = raw.toLowerCase();
	const out: Suggestion[] = [];
	if (!neg && "sort".startsWith(prefix)) {
		const other = config.sorts.find((s) => s.key !== config.defaultSort) ?? config.sorts[0];
		out.push({
			kind: "card",
			label: "sort:",
			description: t("public.search.sort_description"),
			example: `sort:${other.key}`,
			insert: "sort:"
		});
	}
	for (const f of config.fields) {
		if (!f.key.toLowerCase().startsWith(prefix)) continue;
		out.push({
			kind: "card",
			label: `${f.key}:`,
			description: say(t, f.description),
			example: f.example,
			insert: `${neg}${f.key}:`
		});
	}
	return out;
}

/** What goes between the parentheses of a word like `before(…)`. */
function argHints<T, C>(raw: string, field: Field<T, C> | undefined, t: Translate): Suggestion[] {
	if (field?.kind === "date") {
		return [
			{
				kind: "hint",
				label: t("public.search.date_hint"),
				examples: ["2026", "2026-10", "2026-10-05"]
			}
		];
	}
	if (field?.kind === "number") return [numberHint(t)];
	if (field?.kind === "has") {
		const thing = raw
			.slice(raw.indexOf(":") + 1)
			.split(/[:(]/)[0]
			.toLowerCase();
		return field.things.find((h) => h.value === thing)?.count ? [numberHint(t)] : [];
	}
	return [];
}

function sortSuggestions<T, C>(
	value: string,
	config: ListConfig<T, C>,
	t: Translate
): Suggestion[] {
	const out: Suggestion[] = [];
	for (const s of config.sorts) {
		if (!s.key.toLowerCase().includes(value)) continue;
		const opposite = s.dir === "asc" ? "desc" : "asc";
		out.push({
			kind: "card",
			label: s.key,
			description: sortCaption(t, s, s.dir, s.key === config.defaultSort),
			insert: `sort:${s.key}`,
			final: true
		});
		out.push({
			kind: "card",
			label: `${s.key}-${opposite}`,
			description: sortCaption(t, s, opposite, false),
			insert: `sort:${s.key}-${opposite}`,
			final: true
		});
	}
	return out;
}

/** The values a filter takes, narrowed by what's typed after the colon. */
function valueSuggestions<T, C>(
	field: Field<T, C>,
	value: string,
	prefix: string,
	items: readonly T[],
	t: Translate
): Suggestion[] {
	if (field.kind === "date") {
		// Only words that start with what's typed: Tab on a finished `updated:2026-10` must not
		// swap it for a word card.
		return [
			...[
				wordCard(prefix, "before", t("public.search.before"), `${field.key}:before(2026-10)`),
				wordCard(prefix, "after", t("public.search.after"), `${field.key}:after(2026-10)`)
			].filter((c) => c.label.startsWith(value)),
			{
				kind: "hint",
				label: t("public.search.or_date_hint"),
				examples: ["2026-10", "2026-10-05"]
			}
		];
	}
	if (field.kind === "number") {
		return [
			wordCard(prefix, "over", t("public.search.over"), `${field.key}:over(100)`),
			wordCard(prefix, "under", t("public.search.under"), `${field.key}:under(10)`)
		].filter((c) => c.label.startsWith(value));
	}
	if (field.kind === "has") {
		const [thingKey, kindKey] = value.split(":");
		if (kindKey === undefined) {
			return field.things
				.filter((h) => h.value.startsWith(thingKey))
				.map((h) => ({
					kind: "card",
					label: h.value,
					description: say(t, h.label),
					insert: `${prefix}${h.value}`,
					// Things with kinds or a count lead on, so no space after them.
					final: !h.kinds && !h.count
				}));
		}
		const thing = field.things.find((h) => h.value === thingKey);
		return (thing?.kinds ?? [])
			.filter((k) => k.value.startsWith(kindKey))
			.map((k) => ({
				kind: "card",
				label: k.value,
				description: say(t, k.label),
				insert: `${prefix}${thing!.value}:${k.value}`,
				final: true
			}));
	}
	if (field.kind === "enum") {
		return field.values
			.filter((v) => v.value.toLowerCase().includes(value))
			.map((v) => ({
				kind: "card",
				label: v.value,
				description: say(t, v.label),
				insert: `${prefix}${v.value}`,
				final: true
			}));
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
		.map((v) => ({ kind: "card", label: v, insert: `${prefix}${quote(v)}`, final: true }));
}

export function suggest<T, C>(
	text: string,
	caret: number,
	config: ListConfig<T, C>,
	items: readonly T[],
	t: Translate = english
): Suggestion[] {
	const at = tokenAt(text, caret);
	const neg = /^[-!]/.test(at.raw) ? at.raw[0] : "";
	const raw = neg ? at.raw.slice(1) : at.raw;

	if (at.part === "key") return keySuggestions(raw, neg, config, t);

	const key = at.key!;
	const field = config.fields.find((f) => f.key.toLowerCase() === key);

	// A text value is literal, so a `(` in it is part of the value, not the start of an argument.
	if (at.part === "arg" && field?.kind !== "text") return argHints(raw, field, t);

	const value = raw
		.slice(raw.indexOf(":") + 1)
		.replaceAll('"', "")
		.toLowerCase();

	if (key === "sort") return neg ? [] : sortSuggestions(value, config, t);
	if (!field) return [];
	const prefix = `${neg}${raw.slice(0, raw.indexOf(":") + 1)}`;
	return valueSuggestions(field, value, prefix, items, t);
}
