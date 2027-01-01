import type { Override } from "./core";
import { en, pt } from "./dict";

/** A line fixed on the Translations page. */
export type Fix = Override & {
	/** The repo lines when the fix was made, to spot a line that changed since. */
	base_en: string;
	base_pt: string;
	/** The text last put in a pull request. */
	sent_text?: string;
};

export type Dicts = {
	en: Record<string, { text: string }>;
	pt: Partial<Record<string, string>>;
};
const DEPLOYED: Dicts = { en, pt };

/**
 * - `live`: the repo has it, or had it and was changed again since.
 * - `waiting`: to be published.
 * - `out_of_date`: the repo's English or Portuguese changed since it was made, so someone should
 *   check it still fits.
 * - `unused`: the site no longer has the line.
 */
export type FixState = "live" | "waiting" | "out_of_date" | "unused";

/** Where a fix stands against the repo's dictionaries (by default the ones this build has). */
export function fixState(fix: Fix, dicts: Dicts = DEPLOYED): FixState {
	if (!Object.hasOwn(dicts.en, fix.key)) return "unused";
	const repo = { en: dicts.en[fix.key].text, pt: dicts.pt[fix.key] ?? "" };
	const base = { en: fix.base_en, pt: fix.base_pt };
	if (fix.text === repo[fix.locale]) return "live";

	const wasSent = fix.sent_text === fix.text;
	const repoMovedOn = repo[fix.locale] !== base[fix.locale];
	if (wasSent && repoMovedOn) return "live";

	return repo.en === base.en && repo.pt === base.pt ? "waiting" : "out_of_date";
}
