export type HistoryEntry = { text: string; by: number; at: number };

export const HISTORY_MAX = 10;

/** Newest first; the oldest versions past `max` are dropped. */
export function pushHistory(
	history: HistoryEntry[],
	entry: HistoryEntry,
	max = HISTORY_MAX
): HistoryEntry[] {
	return [entry, ...history].slice(0, max);
}

// A copy of $lib/i18n/core's `placeholders`: Convex can't import from the app.
function placeholders(text: string): string[] {
	return [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
}

/**
 * Why a fix can't go live, as an error key, or null when it can. An empty fix would blank the line
 * on the site, and a missing or extra {placeholder} would show raw braces.
 */
export function checkFix(english: string, text: string): string | null {
	if (!text.trim()) return "errors.translation_empty";
	if (placeholders(english).join() !== placeholders(text).join()) {
		return "errors.translation_placeholders";
	}
	return null;
}
