// Site colors as hex, for places that can't read oklch: the browser's theme-color (Discord paints
// the embed stripe with it) and the share images. Computed from the theme generator's DEFAULT_THEME,
// so they match tokens.css at any hue.
import { oklchToHex } from "./theme/color";
import { DEFAULT_THEME } from "./theme/default-theme";
import { resolvePalette, tokenAt } from "./theme/resolve";
import type { PaletteName } from "./theme/model";
import { scaleChroma } from "./theme/player-theme";
import { isEmptyLook, type Look } from "./look";

/** tokens.css's default --hue. */
export const SITE_HUE = 0;

const PALETTE = resolvePalette(DEFAULT_THEME);
const hex = (name: PaletteName, hue: number | null) =>
	oklchToHex(tokenAt(PALETTE[name], hue ?? SITE_HUE));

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
	if (isEmptyLook(look)) return hex("accent-color", null);
	const palette = look!.theme
		? resolvePalette(look!.theme)
		: resolvePalette(scaleChroma(DEFAULT_THEME, Math.min(2, Math.max(0, look!.chroma))));
	return oklchToHex(tokenAt(palette["accent-color"], look!.hue ?? SITE_HUE));
}

export function ogPalette(hue: number | null): OgPalette {
	return {
		crust: hex("crust", hue),
		surface: hex("surface", hue),
		layer1: hex("layer-1", hue),
		text: hex("text", hue),
		muted: hex("text-muted", hue),
		accent: hex("accent-color", hue),
		onAccent: hex("on-accent-color", hue)
	};
}
