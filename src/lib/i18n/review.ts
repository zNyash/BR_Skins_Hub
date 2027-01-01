import type { Locale } from "./core";
import { en, pt, type Key } from "./dict";
import { fixState, type Fix, type FixState } from "./fix-state";

export type LineStatus = "untranslated" | "waiting" | "out_of_date" | "plain";

export type HistoryEntry = { text: string; by: number; at: number };

/** A fix from the `translations` table, as `translations.list` returns it. */
export type FixRow = Fix & { updated_by: number; updated_at: number; history: HistoryEntry[] };

/** What `/api/translations/publish` answers: whether it can publish, and the open pull request. */
export type PublishStatus = { available: boolean; url: string | null };
/** What a publish did. `skipped` fixes were left out because the repo changed their line. */
export type PublishSummary = { url: string | null; sent: number; skipped: number };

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
	/** Fixes the repo doesn't have yet. */
	fixedPt?: string;
	fixedEn?: string;
	/** Who made the latest of those, and when. */
	by?: number;
	at?: number;
	status: LineStatus;
	/** Per fix: the repo text changed since it was made. */
	outOfDate: Record<Locale, boolean>;
	history: Record<Locale, HistoryEntry[]>;
};

/** The line's status is the one that most needs a look across its two languages. */
function lineStatus(key: Key, states: Record<Locale, FixState>): LineStatus {
	if (states.en === "out_of_date" || states.pt === "out_of_date") return "out_of_date";
	// An English fix alone doesn't translate the line.
	if (!pt[key]?.trim() && states.pt !== "waiting") return "untranslated";
	if (states.en === "waiting" || states.pt === "waiting") return "waiting";
	return "plain";
}

/** One line per dictionary key, in dictionary order, with its fixes merged in. */
export function buildLines(rows: FixRow[]): Line[] {
	const byKey = new Map<string, Partial<Record<Locale, FixRow>>>();
	for (const row of rows) byKey.set(row.key, { ...byKey.get(row.key), [row.locale]: row });

	return (Object.keys(en) as Key[]).map((key) => {
		const rowsOfKey = byKey.get(key) ?? {};
		const stateOf = (l: Locale) => (rowsOfKey[l] ? fixState(rowsOfKey[l]) : "live");
		const states = { en: stateOf("en"), pt: stateOf("pt") };
		const unpublished = (l: Locale) => (states[l] === "live" ? undefined : rowsOfKey[l]);
		const fixes = { en: unpublished("en"), pt: unpublished("pt") };
		const latest = [fixes.pt, fixes.en]
			.filter((r) => r !== undefined)
			.toSorted((a, b) => b.updated_at - a.updated_at)[0];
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
			status: lineStatus(key, states),
			outOfDate: { pt: states.pt === "out_of_date", en: states.en === "out_of_date" },
			history: { pt: rowsOfKey.pt?.history ?? [], en: rowsOfKey.en?.history ?? [] }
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

/** Whether the line has a fix that the next publish sends. */
export function hasWaitingFix(line: Line): boolean {
	const waits = (fixed: string | undefined, outOfDate: boolean) =>
		fixed !== undefined && !outOfDate;
	return waits(line.fixedEn, line.outOfDate.en) || waits(line.fixedPt, line.outOfDate.pt);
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
