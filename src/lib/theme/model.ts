import type { AliasName, Bezier, LayerName, PaletteName, Series, StatusName } from "./names";

export * from "./names";

/**
 * One color. `follow` colors move with the page: `h` is an offset from the page hue, and intensity
 * scales them where intensity applies (layers and text). Exact colors keep `h` in degrees and stay
 * as picked.
 */
export type Color = { l: number; c: number; h: number; alpha?: number; follow: boolean };

/** The layer curve's hue, read the same way as a color's. */
export type LayerHue = { follow: boolean; h: number };

export type LayerChroma =
	| { kind: "series"; series: Series }
	| { kind: "fixed"; c: number }
	| { kind: "follow"; factor: number };

/** `h` is always degrees. With `matchAccent`, the color copies the accent's L and C at `h`. */
export type StatusEntry = { matchAccent: boolean; h: number; color: Color; on: Color | null };

export type AliasValue = { ref: PaletteName } | { custom: Color };

export type Theme = {
	version: 2;
	layers: {
		l: Series;
		chroma: LayerChroma;
		hue: LayerHue;
		/** Layers set by hand; the rest come from the curve. */
		overrides: Partial<Record<LayerName, Color>>;
	};
	text: Color;
	textMuted: Color;
	accent: Color;
	onAccent: Color;
	status: Record<StatusName, StatusEntry>;
	overlay: Color;
	aliases: Record<AliasName, AliasValue>;
	radius: Series;
	motion: {
		easeOut: Bezier;
		easeDrawer: Bezier;
		durations: { fast: number; base: number; slow: number };
	};
};

// What a player can set: the generator's colors, without the site-wide radius and motion.
export type PlayerTheme = Omit<Theme, "radius" | "motion">;
