import type { Entry, Locale } from "./core";
import { en, pt, type Key } from "./dict";

export type LineStatus = "untranslated" | "fixed" | "out_of_date" | "plain";

export type HistoryEntry = { text: string; by: number; at: number };

/** A fix from the `translations` table, as `translations.list` returns it. */
export type FixRow = {
	key: string;
	locale: Locale;
	text: string;
	base_en: string;
	base_pt: string;
	updated_by: number;
	updated_at: number;
	history: HistoryEntry[];
};

type Dicts = { en: Record<string, Entry>; pt: Partial<Record<string, string>> };
const REPO: Dicts = { en, pt };

/**
 * Where a line stands. A fix is out of date once the repo's English or Portuguese changed after it
 * was made, so someone should check it still fits. `dicts` is only for tests.
 */
export function lineStatus(
	key: string,
	row: Pick<FixRow, "base_en" | "base_pt"> | undefined,
	dicts: Dicts = REPO
): LineStatus {
	if (row) {
		const current = row.base_en === dicts.en[key]?.text && row.base_pt === (dicts.pt[key] ?? "");
		return current ? "fixed" : "out_of_date";
	}
	return dicts.pt[key]?.trim() ? "plain" : "untranslated";
}

/** Fixes for keys the site no longer has: they do nothing and can be deleted. */
export function unusedRows<R extends { key: string }>(rows: R[]): R[] {
	return rows.filter((r) => !Object.hasOwn(en, r.key));
}

export type Line = {
	key: Key;
	/** The key's first segment ("errors" for "errors.not_found"), what the page groups by. */
	area: string;
	note: string;
	/** The repo lines. */
	en: string;
	pt: string;
	fixedPt?: string;
	fixedEn?: string;
	/** Who made the latest fix on this line, and when. */
	by?: number;
	at?: number;
	status: LineStatus;
	/** Per fix: the repo text changed since it was made. */
	outOfDate: Record<Locale, boolean>;
	history: Record<Locale, HistoryEntry[]>;
};

const RANK: Record<LineStatus, number> = { plain: 0, fixed: 1, untranslated: 2, out_of_date: 3 };

/** One line per dictionary key, in dictionary order, with its fixes merged in. */
export function buildLines(rows: FixRow[]): Line[] {
	const byKey = new Map<string, Partial<Record<Locale, FixRow>>>();
	for (const row of rows) byKey.set(row.key, { ...byKey.get(row.key), [row.locale]: row });

	return (Object.keys(en) as Key[]).map((key) => {
		const fixes = byKey.get(key) ?? {};
		const fixed = [fixes.pt, fixes.en].filter((r) => r !== undefined);
		const latest = fixed.toSorted((a, b) => b.updated_at - a.updated_at)[0];
		// The line's status is the one that most needs a look across its two fixes.
		// An English fix alone doesn't translate the line, so without a Portuguese fix it can still
		// be "not translated".
		const statuses = fixed.map((r) => lineStatus(key, r));
		if (!fixes.pt) statuses.push(lineStatus(key, undefined));
		const status = statuses.reduce((a, b) => (RANK[b] > RANK[a] ? b : a));
		return {
			key,
			area: key.split(".")[0],
			note: en[key].note,
			en: en[key].text,
			pt: pt[key] ?? "",
			fixedPt: fixes.pt?.text,
			fixedEn: fixes.en?.text,
			by: latest?.updated_by,
			at: latest?.updated_at,
			status,
			outOfDate: {
				pt: !!fixes.pt && lineStatus(key, fixes.pt) === "out_of_date",
				en: !!fixes.en && lineStatus(key, fixes.en) === "out_of_date"
			},
			history: { pt: fixes.pt?.history ?? [], en: fixes.en?.history ?? [] }
		};
	});
}

// Case and accent blind, so "nao" finds "não".
const fold = (s: string) =>
	s
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase();

const matches = (fields: string[], words: string[]) => {
	const haystack = fold(fields.join("\n"));
	return words.every((w) => haystack.includes(w));
};
const words = (query: string) => fold(query).split(/\s+/).filter(Boolean);

/** The lines whose key, English, Portuguese (repo or fixed) or note contain every word of `query`. */
export function searchLines(lines: Line[], query: string): Line[] {
	const w = words(query);
	if (!w.length) return lines;
	return lines.filter((l) =>
		matches([l.key, l.en, l.pt, l.fixedEn ?? "", l.fixedPt ?? "", l.note], w)
	);
}

/** Unused fixes whose key or text contain every word of `query`. */
export function searchRows<R extends { key: string; text: string }>(rows: R[], query: string): R[] {
	const w = words(query);
	return w.length ? rows.filter((r) => matches([r.key, r.text], w)) : rows;
}

/** [area, lines] pairs, areas in the order they first appear. */
export function groupByArea(lines: Line[]): [string, Line[]][] {
	const byArea = new Map<string, Line[]>();
	for (const line of lines) {
		const group = byArea.get(line.area);
		if (group) group.push(line);
		else byArea.set(line.area, [line]);
	}
	return [...byArea];
}
