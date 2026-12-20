import { inSrgbGamut, parseColor } from "./color";
import type { Color } from "./model";
import { colorAt, wrapHue } from "./resolve";

/** The picker square's chroma range: past this nothing is in sRGB anyway. */
export const SQUARE_C_MAX = 0.37;

const round = (n: number, digits: number) => Number(n.toFixed(digits));

/** The most chroma sRGB can show at this lightness and hue (degrees), to 0.001. */
export function maxChroma(l: number, h: number): number {
	let lo = 0;
	let hi = SQUARE_C_MAX;
	if (inSrgbGamut({ l, c: hi, h })) return hi;
	while (hi - lo > 0.0005) {
		const mid = (lo + hi) / 2;
		if (inSrgbGamut({ l, c: mid, h })) lo = mid;
		else hi = mid;
	}
	return Math.floor(lo * 1000) / 1000;
}

/** Keeps lightness and hue, and lowers chroma to what a screen can show. */
export function clampToGamut<T extends { l: number; c: number; h: number }>(color: T): T {
	return { ...color, c: Math.min(color.c, maxChroma(color.l, color.h)) };
}

export function isOutOfGamut(color: Color, pageHue: number): boolean {
	return !inSrgbGamut(colorAt(color, pageHue));
}

/** The same look with the hue in degrees. */
export function toExact(color: Color, pageHue: number): Color {
	if (!color.follow) return color;
	return { ...color, h: Math.round(wrapHue(pageHue + color.h)), follow: false };
}

/** The same look with the hue as an offset from the page hue, in −180…180. */
export function toFollow(color: Color, pageHue: number): Color {
	if (color.follow) return color;
	const offset = ((((color.h - pageHue) % 360) + 540) % 360) - 180;
	return { ...color, h: Math.round(offset), follow: true };
}

/** A typed CSS color as an exact color, or null when it doesn't parse. */
export function colorFromCss(css: string): Color | null {
	const parsed = parseColor(css);
	if (!parsed) return null;
	const color: Color = {
		l: round(parsed.l, 1),
		c: round(parsed.c, 3),
		h: round(parsed.h, 0),
		follow: false
	};
	if (parsed.alpha < 1) color.alpha = round(parsed.alpha, 3);
	return color;
}
