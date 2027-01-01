import { en, pt, type TKey } from "./dict";

export type Locale = "en" | "pt";
export const LOCALES: readonly Locale[] = ["en", "pt"];

export type Entry = { text: string; note: string };
export type Override = { key: string; locale: Locale; text: string };

export function isLocale(v: unknown): v is Locale {
	return v === "en" || v === "pt";
}

export function intlLocale(l: Locale): "en-US" | "pt-BR" {
	return l === "pt" ? "pt-BR" : "en-US";
}

export function htmlLang(l: Locale): "en" | "pt-BR" {
	return l === "pt" ? "pt-BR" : "en";
}

/** The first supported language of an Accept-Language header, by q-value (header order breaks ties). */
function fromAcceptLanguage(header: string): Locale | null {
	const entries = header.split(",").flatMap((part, index) => {
		const [tag, ...params] = part.trim().split(";");
		if (!tag) return [];
		const qParam = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
		const q = qParam ? Number(qParam.slice(2)) : 1;
		return [{ primary: tag.trim().toLowerCase().split("-")[0], q: Number.isNaN(q) ? 0 : q, index }];
	});
	entries.sort((a, b) => b.q - a.q || a.index - b.index);
	for (const { primary, q } of entries) {
		if (q > 0 && isLocale(primary)) return primary;
	}
	return null;
}

export function pickLocale(input: {
	account?: string | null;
	cookie?: string | null;
	acceptLanguage?: string | null;
}): Locale {
	if (isLocale(input.account)) return input.account;
	if (isLocale(input.cookie)) return input.cookie;
	return (input.acceptLanguage && fromAcceptLanguage(input.acceptLanguage)) || "en";
}

/** Repo English, English fixes, then (pt only) repo Portuguese and Portuguese fixes. Unknown keys are dropped. */
function buildDictionary(locale: Locale, overrides: Override[]): Record<string, string> {
	const dict: Record<string, string> = {};
	for (const [key, entry] of Object.entries(en)) dict[key] = entry.text;
	const fix = (l: Locale) => {
		for (const o of overrides) if (o.locale === l && Object.hasOwn(en, o.key)) dict[o.key] = o.text;
	};
	fix("en");
	if (locale === "pt") {
		for (const [key, text] of Object.entries(pt)) if (text) dict[key] = text;
		fix("pt");
	}
	return dict;
}

const repoDictionaries = new Map<Locale, Record<string, string>>();

/** The repo's wording, built once per language and shared by every request, so it's read-only. */
function repoDictionary(locale: Locale): Record<string, string> {
	let dict = repoDictionaries.get(locale);
	if (!dict) {
		dict = Object.freeze(buildDictionary(locale, []));
		repoDictionaries.set(locale, dict);
	}
	return dict;
}

/** The dictionary for a language, with `overrides` shown instead of the repo's wording. */
export function mergeDictionary(locale: Locale, overrides: Override[]): Record<string, string> {
	return overrides.length ? buildDictionary(locale, overrides) : repoDictionary(locale);
}

/** Lines only the dashboard and the translation editor show, about half the dictionary. */
const STAFF_GROUPS = ["dashboard.", "translations."];

const publicDictionaries = new WeakMap<Record<string, string>, Record<string, string>>();

/** The dictionary every page gets: without the staff lines, which the (admin) layout adds back. */
export function publicDictionary(dict: Record<string, string>): Record<string, string> {
	let lines = publicDictionaries.get(dict);
	if (!lines) {
		lines = Object.fromEntries(
			Object.entries(dict).filter(([key]) => !STAFF_GROUPS.some((g) => key.startsWith(g)))
		);
		publicDictionaries.set(dict, lines);
	}
	return lines;
}

export function formatNumber(n: number, l: Locale): string {
	return new Intl.NumberFormat(intlLocale(l)).format(n);
}

export function formatDate(ms: number, l: Locale, opts?: Intl.DateTimeFormatOptions): string {
	return new Intl.DateTimeFormat(intlLocale(l), opts).format(ms);
}

export function placeholders(text: string): string[] {
	return [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
}

export function translate(
	dict: Record<string, string>,
	locale: Locale,
	key: TKey,
	params?: Record<string, string | number>
): string {
	let k: string = key;
	if (typeof params?.count === "number" && Object.hasOwn(dict, `${key}.one`)) {
		// Zero reads as plural in both languages ("0 skins"), though pt-BR's rules call it "one".
		const form =
			params.count === 0 ? "other" : new Intl.PluralRules(intlLocale(locale)).select(params.count);
		k = form === "one" ? `${key}.one` : `${key}.other`;
		if (!Object.hasOwn(dict, k)) k = `${key}.other`;
	}
	const text = Object.hasOwn(dict, k) ? dict[k] : undefined;
	if (text === undefined) return k;
	if (!params) return text;
	return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
		const v = params[name];
		if (v === undefined) return whole;
		return typeof v === "number" ? formatNumber(v, locale) : v;
	});
}
