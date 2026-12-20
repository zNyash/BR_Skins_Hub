// Reads version 1 themes and files, so they can be upgraded. Nothing writes version 1 anymore.
import { english, type Translate } from "$lib/i18n/english";
import * as v from "valibot";
import type { PlayerTheme } from "./model";
import { colorFields, describeIssue } from "./theme-json";

export type { PlayerTheme };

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
