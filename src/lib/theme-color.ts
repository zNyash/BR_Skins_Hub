// Site colors as hex, for places that can't read oklch: the browser's theme-color (Discord paints
// the embed stripe with it) and the share images. Computed from the theme generator's DEFAULT_THEME,
// so they match tokens.css at any hue.
import { oklchToHex } from "./theme/color";
import { DEFAULT_THEME } from "./theme/default-theme";
import { resolvePalette, tokenAt } from "./theme/resolve";
import type { PaletteName } from "./theme/model";
import { scaleChroma } from "./theme/player-theme";
import { clampHue } from "@brskins/ui/hue";
import { isEmptyLook, type Look } from "./look";

/** tokens.css's default --hue. */
export const SITE_HUE = 0;

const SITE_PALETTE = resolvePalette(DEFAULT_THEME);

// The palette a look resolves to, with the hue its page-hue tokens use.
function lookColors(look: Look | null): { palette: typeof SITE_PALETTE; hue: number } {
	if (!look || isEmptyLook(look)) return { palette: SITE_PALETTE, hue: SITE_HUE };
	const palette = look.theme
		? resolvePalette(look.theme)
		: resolvePalette(scaleChroma(DEFAULT_THEME, Math.min(2, Math.max(0, look.chroma))));
	return { palette, hue: clampHue(look.hue) ?? SITE_HUE };
}

export type OgPalette = {
	crust: string;
	surface: string;
	layer1: string;
	text: string;
	muted: string;
	accent: string;
	onAccent: string;
};

export function themeColor(look: Look | null): string {
	const { palette, hue } = lookColors(look);
	return oklchToHex(tokenAt(palette["accent-color"], hue));
}

/** The share images' colors: the player's theme when they have one, else the site's at their hue. */
export function ogPalette(look: Look | null): OgPalette {
	const { palette, hue } = lookColors(look);
	const hex = (name: PaletteName) => oklchToHex(tokenAt(palette[name], hue));
	return {
		crust: hex("crust"),
		surface: hex("surface"),
		layer1: hex("layer-1"),
		text: hex("text"),
		muted: hex("text-muted"),
		accent: hex("accent-color"),
		onAccent: hex("on-accent-color")
	};
}
