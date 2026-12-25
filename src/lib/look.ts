import { clampIntensity } from "$convex/lib/intensity";
import { clampHue } from "@brskins/ui/hue";
import { DEFAULT_THEME } from "./theme/default-theme";
import {
	colorDeclarations,
	parseThemeFile,
	applyIntensity,
	type PlayerTheme
} from "./theme/player-theme";

// What a page's colors are made of: a hue, a chroma scale (used when there is no theme) and an
// optional player theme.
export type Look = { hue: number | null; chroma: number; theme: PlayerTheme | null };

export function isEmptyLook(look: Look | null): boolean {
	return !look || (look.hue === null && look.chroma === 1 && look.theme === null);
}

// A stored theme that no longer parses (old version, hand-edited row) just counts as no theme.
export function lookFromStored(
	hue: number | null | undefined,
	chroma: number | undefined,
	themeJson: string | null | undefined
): Look {
	const parsed = themeJson ? parseThemeFile(themeJson) : null;
	return {
		hue: clampHue(hue),
		chroma: chroma ?? 1,
		theme: parsed?.ok ? parsed.file.theme : null
	};
}

// `page` is undefined off a profile, and null on a profile that sets nothing.
export function pickLook(args: {
	preview: Look | null;
	page: Look | null | undefined;
	viewer: Look | null;
	useMine: boolean;
	replaceOthers: boolean;
}): Look | null {
	const { preview, page, viewer, useMine, replaceOthers } = args;
	if (preview) return preview;
	// On a profile only that player's look counts (a player with nothing gets the site default,
	// never the visitor's), unless the visitor chose to see their own look everywhere.
	if (page !== undefined) return replaceOthers && !isEmptyLook(viewer) ? viewer : page;
	return useMine ? viewer : null;
}

export const themeOf = (look: Look): PlayerTheme =>
	applyIntensity(look.theme ?? DEFAULT_THEME, clampIntensity(look.chroma));

// Only re-formatted numbers and picklist var refs reach this string (see colorDeclarations), so it
// is safe to write into a <style> tag.
export function lookStyle(look: Look | null): string | null {
	if (!look || isEmptyLook(look)) return null;
	const hue = clampHue(look.hue);
	const decls: string[] = hue === null ? [] : [`--hue:${hue}`];
	if (look.theme || look.chroma !== 1) {
		for (const [name, value] of colorDeclarations(themeOf(look))) decls.push(`--${name}:${value}`);
	}
	return `html:root{${decls.join(";")}}`;
}

const isSkinPage = (url: URL) => /^\/skins\/[^/]+\/?$/.test(url.pathname);

/**
 * The look a skin page borrows from the profile it was opened from, so a player's skin keeps
 * their colors. `fromLook` is the page being left's page_look (undefined off a profile). Staying
 * on the same path (the image viewer's query) keeps what's carried; any other page drops it.
 * Returns undefined for nothing carried, or the profile's look (null: a profile that sets nothing).
 */
export function carriedLook(args: {
	from: URL | undefined;
	to: URL | undefined;
	fromLook: Look | null | undefined;
	current: Look | null | undefined;
}): Look | null | undefined {
	const { from, to, fromLook, current } = args;
	if (!from || !to) return undefined;
	if (from.pathname === to.pathname) return current;
	return fromLook !== undefined && isSkinPage(to) ? fromLook : undefined;
}
