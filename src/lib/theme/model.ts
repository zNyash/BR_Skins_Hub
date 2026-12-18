export type Bezier = [x1: number, y1: number, x2: number, y2: number];

export type Series = {
	from: number;
	to: number;
	curve: Bezier;
	round: number;
	pins: Partial<Record<string, number>>;
};

export type HueSource =
	{ kind: "page" } | { kind: "offset"; deg: number } | { kind: "fixed"; deg: number };

export type Chroma = { kind: "fixed"; c: number } | { kind: "follow"; factor: number };

export type Token =
	| { kind: "derived"; l: number; chroma: Chroma; hue: HueSource; alpha?: number }
	| { kind: "manual"; css: string };

// The allowed range of each series, shared by the editors, the summary and the emitter.
export const LIGHTNESS_RANGE: [min: number, max: number] = [0, 100];
export const CHROMA_RANGE: [min: number, max: number] = [0, 0.4];
export const RADIUS_RANGE: [min: number, max: number] = [0, 64];

export const LAYER_NAMES = [
	"crust",
	"surface",
	"layer-1",
	"layer-2",
	"layer-3",
	"layer-4",
	"layer-5"
] as const;

export const STATUS_NAMES = ["success", "warning", "error", "destructive"] as const;

export const RADIUS_STEPS = ["xs", "sm", "md", "lg", "xl"] as const;

export const ALIAS_NAMES = [
	"background",
	"foreground",
	"card",
	"card-foreground",
	"popover",
	"popover-foreground",
	"primary",
	"primary-foreground",
	"secondary",
	"secondary-foreground",
	"muted",
	"muted-foreground",
	"accent",
	"accent-foreground",
	"border",
	"input",
	"ring",
	"sidebar",
	"sidebar-foreground",
	"sidebar-primary",
	"sidebar-primary-foreground",
	"sidebar-accent",
	"sidebar-accent-foreground",
	"sidebar-border",
	"sidebar-ring"
] as const;

export const PALETTE_NAMES = [
	...LAYER_NAMES,
	"text",
	"text-muted",
	"accent-color",
	"on-accent-color",
	"success",
	"on-success",
	"warning",
	"on-warning",
	"error",
	"on-error",
	"destructive",
	"overlay"
] as const;

export type LayerName = (typeof LAYER_NAMES)[number];
export type StatusName = (typeof STATUS_NAMES)[number];
export type RadiusStep = (typeof RADIUS_STEPS)[number];
export type AliasName = (typeof ALIAS_NAMES)[number];
export type PaletteName = (typeof PALETTE_NAMES)[number];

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
