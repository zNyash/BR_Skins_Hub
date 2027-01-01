import { DEFAULT_THEME } from "$lib/theme/default-theme";
import type { Theme } from "$lib/theme/model";
import { parseThemeJson } from "$lib/theme/theme-json";

export const DRAFT_KEY = "theme-generator:draft";

// Storage can be missing or throw (private mode, blocked site data), so the page must work without it.
export function loadDraft(storage?: Storage): Theme {
	try {
		const raw = (storage ?? localStorage).getItem(DRAFT_KEY);
		if (raw !== null) {
			const parsed = parseThemeJson(raw);
			if (parsed.ok) return parsed.theme;
		}
	} catch {
		// fall through to the default
	}
	return structuredClone(DEFAULT_THEME);
}

export function saveDraft(theme: Theme, storage?: Storage): void {
	try {
		(storage ?? localStorage).setItem(DRAFT_KEY, JSON.stringify(theme));
	} catch {
		// the draft just isn't kept
	}
}
