export const SCROLL_KEY = "brskins:translations-scroll";

export type RowTop = { key: string; top: number };

/**
 * The line at the top of the viewport: the last one whose top is at or above the viewport's top
 * edge (a line that is only partly scrolled off still counts). `null` when none is, which is
 * the page resting at its top.
 */
export function topVisibleKey(rows: RowTop[], viewportTop: number): string | null {
	let found: string | null = null;
	for (const row of rows) {
		if (row.top > viewportTop + 1) break;
		found = row.key;
	}
	return found;
}

/** The stored value, or null when it is missing or not a non-empty string. */
export function parseStored(raw: string | null): string | null {
	return raw ? raw : null;
}

export function readSaved(): string | null {
	try {
		return parseStored(localStorage.getItem(SCROLL_KEY));
	} catch {
		return null;
	}
}

export function writeSaved(key: string | null) {
	try {
		if (key) localStorage.setItem(SCROLL_KEY, key);
		else localStorage.removeItem(SCROLL_KEY);
	} catch {
		// Private mode or blocked storage: the page works without remembering.
	}
}
