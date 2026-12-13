import { error } from "@sveltejs/kit";
import { en, pt, type Key } from "$lib/i18n/dict";
import { tRequest } from "$lib/i18n/server";

/**
 * The repo lines for a key, which Convex checks a fix against and keeps as its base. Always from the
 * bundled dictionaries, never from the request. 400 for a key the site doesn't have.
 */
export function repoLines(key: string): { english: string; base_en: string; base_pt: string } {
	if (!Object.hasOwn(en, key)) error(400, tRequest()("errors.translation_unknown_key"));
	const english = en[key as Key].text;
	return { english, base_en: english, base_pt: pt[key as Key] ?? "" };
}
