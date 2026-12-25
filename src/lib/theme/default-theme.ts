import type { Color, PlayerTheme, StatusEntry, Theme } from "./model";

const follow = (l: number, c: number): Color => ({ l, c, h: 0, follow: true });
const exact = (l: number, c: number, h: number): Color => ({ l, c, h, follow: false });

// Stored colors match what matching the accent produces, so unmatching starts from the same look.
const matchedStatus = (h: number): StatusEntry => ({
	matchAccent: true,
	h,
	color: exact(78, 0.145, h),
	on: exact(13, 0.1, h)
});

/** The site's default --hue: osu!'s rose. tokens.css and the share images use it. */
export const SITE_HUE = 350;

// Today's site theme. tokens.css is generated from this object; a test keeps the two in sync.
export const DEFAULT_THEME: Theme = {
	version: 2,
	layers: {
		l: { from: 16, to: 48, curve: [0, 0.05, 0.3, 0.15], round: 1, pins: {} },
		chroma: { kind: "follow", factor: 0.0005 },
		hue: { follow: true, h: 0 },
		overrides: {}
	},
	text: follow(92, 0.012),
	textMuted: follow(74, 0.012),
	accent: { l: 78, c: 0.145, h: 5, follow: true },
	onAccent: follow(13, 0.1),
	status: {
		success: matchedStatus(145),
		warning: matchedStatus(90),
		error: matchedStatus(25),
		destructive: { matchAccent: false, h: 25, color: exact(68, 0.2, 25), on: null }
	},
	overlay: { ...exact(0, 0, 0), alpha: 0.6 },
	aliases: {
		background: { ref: "surface" },
		foreground: { ref: "text" },
		card: { ref: "layer-1" },
		"card-foreground": { ref: "text" },
		popover: { ref: "layer-2" },
		"popover-foreground": { ref: "text" },
		primary: { ref: "accent-color" },
		"primary-foreground": { ref: "on-accent-color" },
		secondary: { ref: "layer-2" },
		"secondary-foreground": { ref: "text" },
		muted: { ref: "layer-1" },
		"muted-foreground": { ref: "text-muted" },
		accent: { ref: "layer-3" },
		"accent-foreground": { ref: "text" },
		border: { ref: "layer-5" },
		input: { ref: "layer-2" },
		ring: { ref: "accent-color" },
		sidebar: { ref: "layer-1" },
		"sidebar-foreground": { ref: "text" },
		"sidebar-primary": { ref: "accent-color" },
		"sidebar-primary-foreground": { ref: "on-accent-color" },
		"sidebar-accent": { ref: "layer-3" },
		"sidebar-accent-foreground": { ref: "text" },
		"sidebar-border": { ref: "layer-5" },
		"sidebar-ring": { ref: "accent-color" }
	},
	radius: { from: 2, to: 8, curve: [0.1, 0, 0.4, 0], round: 1, pins: {} },
	motion: {
		easeOut: [0.16, 1, 0.3, 1],
		easeDrawer: [0.32, 0.72, 0, 1],
		durations: { fast: 100, base: 150, slow: 200 }
	}
};

/** The site default's colors, as a fresh object a player can start from. */
export function siteDefaultPlayerTheme(): PlayerTheme {
	const { radius, motion, ...colors } = structuredClone(DEFAULT_THEME);
	void radius;
	void motion;
	return colors;
}
