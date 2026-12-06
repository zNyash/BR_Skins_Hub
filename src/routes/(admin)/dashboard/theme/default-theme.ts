import type { HueSource, StatusEntry, Theme, Token } from "./model";

const page: HueSource = { kind: "page" };

const derived = (l: number, c: number, hue: HueSource = page): Token => ({
	kind: "derived",
	l,
	chroma: { kind: "fixed", c },
	hue
});

// Stored colors match what linking produces, so unlinking an entry starts from the same look.
const linkedStatus = (hue: number): StatusEntry => ({
	hue,
	linked: true,
	color: derived(75, 0.16, { kind: "fixed", deg: hue }),
	on: derived(13, 0.1, { kind: "fixed", deg: hue })
});

// Today's site theme. tokens.css is generated from this object; a test keeps the two in sync.
export const DEFAULT_THEME: Theme = {
	version: 1,
	layers: {
		l: { from: 12, to: 44, curve: [0, 0.05, 0.3, 0.15], round: 1, pins: {} },
		chroma: { kind: "follow", factor: 0.0011 },
		hue: page,
		overrides: {}
	},
	text: derived(90, 0.025),
	textMuted: derived(70, 0.025),
	accent: derived(75, 0.16),
	onAccent: derived(13, 0.1),
	status: {
		success: linkedStatus(145),
		warning: linkedStatus(90),
		error: linkedStatus(25),
		destructive: {
			hue: 25,
			linked: false,
			color: derived(68, 0.2, { kind: "fixed", deg: 25 }),
			on: null
		}
	},
	overlay: {
		kind: "derived",
		l: 0,
		chroma: { kind: "fixed", c: 0 },
		hue: { kind: "fixed", deg: 0 },
		alpha: 0.6
	},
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
