import type { AliasName, Bezier, LayerName, PaletteName, Series, StatusName } from "../names";

export * from "../names";

export type HueSource =
	{ kind: "page" } | { kind: "offset"; deg: number } | { kind: "fixed"; deg: number };

export type Chroma = { kind: "fixed"; c: number } | { kind: "follow"; factor: number };

export type Token =
	| { kind: "derived"; l: number; chroma: Chroma; hue: HueSource; alpha?: number }
	| { kind: "manual"; css: string };

export type StatusEntry = { hue: number; linked: boolean; color: Token; on: Token | null };

export type AliasValue = { ref: PaletteName } | { custom: Token };

export type Theme = {
	version: 1;
	layers: {
		l: Series;
		chroma: { kind: "series"; series: Series } | Chroma;
		hue: HueSource;
		overrides: Partial<Record<LayerName, Token>>;
	};
	text: Token;
	textMuted: Token;
	accent: Token;
	onAccent: Token;
	status: Record<StatusName, StatusEntry>;
	overlay: Token;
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
