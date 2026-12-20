import {
	LAYER_NAMES,
	type AliasName,
	type Color,
	type LayerName,
	type PaletteName,
	type PlayerTheme,
	type StatusName
} from "./model";
import { resolvePalette } from "./resolve";

type OnStatus = Exclude<StatusName, "destructive">;

/** Every color the editor can open, by where it lives in the theme. */
export type ColorPath =
	| "text"
	| "textMuted"
	| "accent"
	| "onAccent"
	| "overlay"
	| `layer:${LayerName}`
	| `status:${StatusName}`
	| `statusOn:${OnStatus}`
	| `alias:${AliasName}`;

const PALETTE_OF: Record<"text" | "textMuted" | "accent" | "onAccent" | "overlay", PaletteName> = {
	text: "text",
	textMuted: "text-muted",
	accent: "accent-color",
	onAccent: "on-accent-color",
	overlay: "overlay"
};

const split = (path: ColorPath) => path.split(":") as [string, string?];

/** The color as it shows: a curve layer or a status that matches the accent reads as resolved. */
export function colorOf(theme: PlayerTheme, path: ColorPath): Color {
	const palette = resolvePalette(theme);
	const [kind, name] = split(path);
	if (kind === "layer") return palette[name as LayerName];
	if (kind === "status") return palette[name as StatusName];
	if (kind === "statusOn") return palette[`on-${name as OnStatus}`];
	if (kind === "alias") {
		const alias = theme.aliases[name as AliasName];
		return "ref" in alias ? palette[alias.ref] : alias.custom;
	}
	return palette[PALETTE_OF[kind as keyof typeof PALETTE_OF]];
}

/** A new theme with the color written where the path points. */
export function withColor(theme: PlayerTheme, path: ColorPath, color: Color): PlayerTheme {
	const next = structuredClone(theme);
	const [kind, name] = split(path);
	if (kind === "layer") next.layers.overrides[name as LayerName] = color;
	else if (kind === "status") {
		const entry = next.status[name as StatusName];
		// While it matches the accent, only the hue is the status's own.
		if (!entry.matchAccent) entry.color = color;
		entry.h = Math.round(color.h);
	} else if (kind === "statusOn") next.status[name as OnStatus].on = color;
	else if (kind === "alias") next.aliases[name as AliasName] = { custom: color };
	else next[kind as keyof typeof PALETTE_OF] = color;
	return next;
}

/** The color's name as the CSS variable calls it ("accent-color", "on-success"). */
export function nameOf(path: ColorPath): string {
	const [kind, name] = split(path);
	if (kind === "statusOn") return `on-${name}`;
	if (name) return name;
	return PALETTE_OF[kind as keyof typeof PALETTE_OF];
}

/** Intensity applies to the layers and the text. */
export const isScaled = (path: ColorPath) =>
	path.startsWith("layer:") || path === "text" || path === "textMuted";

export function pathOfPalette(name: PaletteName): ColorPath {
	if ((LAYER_NAMES as readonly string[]).includes(name)) return `layer:${name as LayerName}`;
	if (name.startsWith("on-") && name !== "on-accent-color")
		return `statusOn:${name.slice(3) as OnStatus}`;
	const own = Object.entries(PALETTE_OF).find(([, palette]) => palette === name);
	return own ? (own[0] as ColorPath) : `status:${name as StatusName}`;
}

/** Turns a status's accent match on or off without changing how it looks. */
export function withMatchAccent(theme: PlayerTheme, name: StatusName, on: boolean): PlayerTheme {
	const next = structuredClone(theme);
	const palette = resolvePalette(theme);
	const entry = next.status[name];
	if (!on) {
		entry.color = palette[name];
		if (name !== "destructive") entry.on = palette[`on-${name}`];
	}
	entry.matchAccent = on;
	return next;
}

/** By hand: every layer gets its current color as its own. Back to the curve: none do. */
export function setLayersByHand(theme: PlayerTheme, byHand: boolean): PlayerTheme {
	const palette = resolvePalette(theme);
	const overrides = byHand
		? Object.fromEntries(LAYER_NAMES.map((name) => [name, palette[name]]))
		: {};
	return { ...theme, layers: { ...theme.layers, overrides } };
}

export const isByHand = (theme: PlayerTheme) =>
	LAYER_NAMES.every((name) => theme.layers.overrides[name] !== undefined);

/** A layer set by hand goes back to the curve. */
export function backToCurve(theme: PlayerTheme, name: LayerName): PlayerTheme {
	const next = structuredClone(theme);
	delete next.layers.overrides[name];
	return next;
}
