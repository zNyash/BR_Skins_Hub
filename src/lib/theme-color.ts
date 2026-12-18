// Site colors as hex, for places that can't read oklch: the browser's theme-color (Discord paints
// the embed stripe with it) and the share images. Computed from the theme generator's DEFAULT_THEME,
// so they match tokens.css at any hue.
import { oklchToHex } from "./theme/color";
import { DEFAULT_THEME } from "./theme/default-theme";
import { resolvePalette, tokenAt } from "./theme/resolve";
import type { PaletteName } from "./theme/model";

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

export function themeColor(hue: number | null): string {
	return hex("accent-color", hue);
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
