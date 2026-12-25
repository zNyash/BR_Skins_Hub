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

/** A profile's look borrowed by the skin page at `path` (null: a profile that sets nothing). */
export type Carried = { path: string; look: Look | null };

/**
 * What a navigation does to the carried look, so a player's skin keeps their colors. `fromLook`
 * is the page being left's page_look (undefined off a profile). Profile → skin page carries it;
 * everything else leaves it as it is: it stops showing once the path changes (carriedOn), on the
 * same render as the new page, so the old page never flashes the site colors on its way out.
 */
export function carriedLook(args: {
	from: URL | undefined;
	to: URL | undefined;
	fromLook: Look | null | undefined;
	current: Carried | undefined;
}): Carried | undefined {
	const { from, to, fromLook, current } = args;
	if (from && to && fromLook !== undefined && isSkinPage(to)) {
		return { path: to.pathname, look: fromLook };
	}
	return current;
}

/** The carried look for the page at `pathname`, or undefined when it was carried elsewhere. */
export function carriedOn(carried: Carried | undefined, pathname: string): Look | null | undefined {
	return carried?.path === pathname ? carried.look : undefined;
}
