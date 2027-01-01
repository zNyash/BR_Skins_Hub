import { english, type Translate } from "$lib/i18n/english";
import * as v from "valibot";
import { colorDeclarations } from "./emit";
import { LAYER_NAMES, type Color, type LayerChroma, type PlayerTheme, type Series } from "./model";
import { describeIssue, playerThemeSchema } from "./theme-json";
import { upgradePlayerTheme } from "./upgrade";
import { parseThemeFile as parseThemeFileV1 } from "./v1/player-theme";

export type { PlayerTheme };
export { colorDeclarations };

export type ThemeFile = { theme: PlayerTheme; hue: number | null };

export const THEME_MAX_BYTES = 32_768;

const hue = v.nullable(v.pipe(v.number(), v.finite(), v.minValue(0), v.maxValue(360)));
const fileSchema = v.object({ version: v.literal(2), theme: playerThemeSchema, hue });

// The profile stores whole degrees.
const wholeHue = (h: number | null) => (h === null ? null : Math.round(h));

/**
 * Takes an exported file or a bare theme (a full generator theme's radius and motion are dropped),
 * version 1 or 2. Version 1 comes back upgraded.
 */
export function parseThemeFile(
	raw: string,
	t: Translate = english
): { ok: true; file: ThemeFile } | { ok: false; error: string } {
	if (new TextEncoder().encode(raw).length > THEME_MAX_BYTES) {
		return { ok: false, error: t("theme.too_large") };
	}
	let json: unknown;
	try {
		json = JSON.parse(raw);
	} catch {
		return { ok: false, error: t("theme.not_json") };
	}
	const isFile = typeof json === "object" && json !== null && "theme" in json;
	const version = (isFile ? (json as { theme: unknown }).theme : json) as { version?: unknown };
	if (typeof version === "object" && version !== null && version.version === 1) {
		const old = parseThemeFileV1(raw, t);
		if (!old.ok) return old;
		return { ok: true, file: { theme: upgradePlayerTheme(old.file.theme), hue: old.file.hue } };
	}
	if (isFile) {
		const result = v.safeParse(fileSchema, json);
		if (!result.success) return { ok: false, error: describeIssue(result.issues[0], t) };
		const { theme, hue } = result.output;
		return { ok: true, file: { theme: theme as PlayerTheme, hue: wholeHue(hue) } };
	}
	const result = v.safeParse(playerThemeSchema, json);
	if (!result.success) return { ok: false, error: describeIssue(result.issues[0], t) };
	return { ok: true, file: { theme: result.output as PlayerTheme, hue: null } };
}

export function exportThemeFile({ theme, hue }: ThemeFile): string {
	return JSON.stringify({ version: 2, theme, hue }, null, 2);
}

const round = (n: number) => Number(n.toFixed(4));

const scaleSeries = (series: Series, scale: number): Series => ({
	...series,
	from: round(series.from * scale),
	to: round(series.to * scale),
	pins: Object.fromEntries(Object.entries(series.pins).map(([k, n]) => [k, round(n! * scale)]))
});

function scaleLayerChroma(chroma: LayerChroma, scale: number): LayerChroma {
	if (chroma.kind === "series")
		return { kind: "series", series: scaleSeries(chroma.series, scale) };
	if (chroma.kind === "fixed") return { kind: "fixed", c: round(chroma.c * scale) };
	return { kind: "follow", factor: round(chroma.factor * scale) };
}

const scaleColor = (color: Color, scale: number): Color =>
	color.follow ? { ...color, c: round(color.c * scale) } : color;

/**
 * Intensity: multiplies the chroma of the layers and the text that follow the page. Accent, status,
 * overlay and aliases keep their color, and exact colors are never touched.
 */
export function applyIntensity(theme: PlayerTheme, scale: number): PlayerTheme {
	const { layers } = theme;
	return {
		...theme,
		layers: {
			...layers,
			chroma: layers.hue.follow ? scaleLayerChroma(layers.chroma, scale) : layers.chroma,
			overrides: Object.fromEntries(
				Object.entries(layers.overrides).map(([k, color]) => [k, scaleColor(color!, scale)])
			)
		},
		text: scaleColor(theme.text, scale),
		textMuted: scaleColor(theme.textMuted, scale)
	};
}

/** How much of the theme intensity changes: every layer and text color, some, or none. */
export function intensityEffect(theme: PlayerTheme): "all" | "some" | "none" {
	const { layers } = theme;
	const follows = [
		...LAYER_NAMES.map((name) => layers.overrides[name]?.follow ?? layers.hue.follow),
		theme.text.follow,
		theme.textMuted.follow
	];
	if (follows.every(Boolean)) return "all";
	return follows.some(Boolean) ? "some" : "none";
}
