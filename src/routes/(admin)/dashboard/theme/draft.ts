import { DEFAULT_THEME } from "./default-theme";
import type { Theme } from "./model";
import { parseThemeJson } from "./theme-json";

export const DRAFT_KEY = "theme-generator:draft";

// Storage can be missing or throw (private mode, blocked site data), so the page must work without it.
export function loadDraft(storage: Storage = localStorage): Theme {
	try {
		const raw = storage.getItem(DRAFT_KEY);
		if (raw !== null) {
			const parsed = parseThemeJson(raw);
			if (parsed.ok) return parsed.theme;
		}
	} catch {
		// fall through to the default
	}
	return structuredClone(DEFAULT_THEME);
}

export function saveDraft(theme: Theme, storage: Storage = localStorage): void {
	try {
		storage.setItem(DRAFT_KEY, JSON.stringify(theme));
	} catch {
		// the draft just isn't kept
	}
}
