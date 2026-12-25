import { clampHue } from "@brskins/ui/hue";
import { SITE_HUE } from "./theme-color";

/** The hue behind an avatar's initial: the player's own, else the site's default. */
export function fallbackHue(hue?: number | null): number {
	return clampHue(hue) ?? SITE_HUE;
}

/**
 * Up to two letters for the placeholder, letters only (digits, dashes and symbols are skipped, so
 * "-Hirata" is "HI"): the first two letters of a one-word name, else the first letter of each of
 * the first two words ("Blue Dragon" is "BD"). Null when the name has no letters.
 */
export function initials(name?: string | null): string | null {
	const [first, second] = (name ?? "").match(/\p{L}+/gu) ?? [];
	if (!first) return null;
	const chars = second ? [...first][0] + [...second][0] : [...first].slice(0, 2).join("");
	return chars.toLocaleUpperCase();
}
