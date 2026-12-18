import { english, type Translate } from "$lib/i18n/english";
import * as v from "valibot";
import { colorDeclarations } from "./emit";
import type { Chroma, PlayerTheme, Series, Token } from "./model";
import { colorFields, describeIssue } from "./theme-json";

export type { PlayerTheme };
export { colorDeclarations };

export type ThemeFile = { theme: PlayerTheme; hue: number | null };

export const THEME_MAX_BYTES = 32_768;

const playerThemeSchema = v.object({ version: v.literal(1), ...colorFields });

const hue = v.nullable(v.pipe(v.number(), v.finite(), v.minValue(0), v.maxValue(360)));
const fileSchema = v.object({ version: v.literal(1), theme: playerThemeSchema, hue });

// Takes a full generator theme (radius and motion are dropped by the schema) or an exported file.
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
	if (typeof json === "object" && json !== null && "theme" in json) {
		const result = v.safeParse(fileSchema, json);
		if (!result.success) return { ok: false, error: describeIssue(result.issues[0], t) };
		const { theme, hue } = result.output;
		// The schema keeps it within 0–360, and the profile stores whole degrees.
		return {
			ok: true,
			file: { theme: theme as PlayerTheme, hue: hue === null ? null : Math.round(hue) }
		};
	}
	const result = v.safeParse(playerThemeSchema, json);
	if (!result.success) return { ok: false, error: describeIssue(result.issues[0], t) };
	const file: ThemeFile = { theme: result.output as PlayerTheme, hue: null };
	return { ok: true, file };
}

export function exportThemeFile({ theme, hue }: ThemeFile): string {
	return JSON.stringify({ version: 1, theme, hue }, null, 2);
}

const round = (n: number) => Number(n.toFixed(4));

const scaleSeries = (series: Series, scale: number): Series => ({
	...series,
	from: round(series.from * scale),
	to: round(series.to * scale),
	pins: Object.fromEntries(Object.entries(series.pins).map(([k, n]) => [k, round(n! * scale)]))
});

const scaleChromaOf = (chroma: Chroma, scale: number): Chroma =>
	chroma.kind === "fixed"
		? { kind: "fixed", c: round(chroma.c * scale) }
		: { kind: "follow", factor: round(chroma.factor * scale) };

const scaleToken = (token: Token, scale: number): Token =>
	token.kind === "manual" ? token : { ...token, chroma: scaleChromaOf(token.chroma, scale) };

// Multiplies the chroma of every derived color; hand-picked colors stay as they are.
export function scaleChroma(theme: PlayerTheme, scale: number): PlayerTheme {
	const tok = (token: Token) => scaleToken(token, scale);
	const { layers } = theme;
	return {
		...theme,
		layers: {
			...layers,
			chroma:
				layers.chroma.kind === "series"
					? { kind: "series", series: scaleSeries(layers.chroma.series, scale) }
					: scaleChromaOf(layers.chroma, scale),
			overrides: Object.fromEntries(
				Object.entries(layers.overrides).map(([k, token]) => [k, tok(token)])
			)
		},
		text: tok(theme.text),
		textMuted: tok(theme.textMuted),
		accent: tok(theme.accent),
		onAccent: tok(theme.onAccent),
		overlay: tok(theme.overlay),
		status: Object.fromEntries(
			Object.entries(theme.status).map(([k, s]) => [
				k,
				{ ...s, color: tok(s.color), on: s.on && tok(s.on) }
			])
		) as PlayerTheme["status"],
		aliases: Object.fromEntries(
			Object.entries(theme.aliases).map(([k, a]) => [
				k,
				"custom" in a ? { custom: tok(a.custom) } : a
			])
		) as PlayerTheme["aliases"]
	};
}
