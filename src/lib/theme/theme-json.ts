import { english, type Translate } from "$lib/i18n/english";
import * as v from "valibot";
import { ALIAS_NAMES, LAYER_NAMES, PALETTE_NAMES, STATUS_NAMES, type Theme } from "./model";
import { upgradeTheme } from "./upgrade";
import { parseThemeJson as parseThemeJsonV1 } from "./v1/theme-json";

const num = v.pipe(v.number(), v.finite());
const nonNegative = v.pipe(num, v.minValue(0));
const unit = v.pipe(num, v.minValue(0), v.maxValue(1));
// x must stay in 0-1 for a valid easing; y may overshoot.
const bezier = v.tuple([unit, num, unit, num]);

const series = v.object({
	from: num,
	to: num,
	curve: bezier,
	round: v.pipe(num, v.gtValue(0)),
	pins: v.record(v.string(), num)
});

// The hue isn't range-checked: the resolver wraps it.
const color = v.object({
	l: v.pipe(num, v.minValue(0), v.maxValue(100)),
	// No upper bound: version 1 allowed any chroma, and an upgraded theme must still parse.
	c: nonNegative,
	h: num,
	alpha: v.optional(unit),
	follow: v.boolean()
});

const layerChroma = v.variant("kind", [
	v.object({ kind: v.literal("series"), series }),
	v.object({ kind: v.literal("fixed"), c: nonNegative }),
	v.object({ kind: v.literal("follow"), factor: nonNegative })
]);

const statusEntry = v.object({
	matchAccent: v.boolean(),
	h: num,
	color,
	on: v.nullable(color)
});

const aliasValue = v.union([
	v.object({ ref: v.picklist(PALETTE_NAMES) }),
	v.object({ custom: color })
]);

const keyed = <const K extends readonly string[], S extends v.GenericSchema>(keys: K, value: S) =>
	v.object(Object.fromEntries(keys.map((k) => [k, value])) as Record<K[number], S>);

// Everything a player can set; the generator adds radius and motion on top.
export const colorFields = {
	layers: v.object({
		l: series,
		chroma: layerChroma,
		hue: v.object({ follow: v.boolean(), h: num }),
		overrides: v.partial(keyed(LAYER_NAMES, color))
	}),
	text: color,
	textMuted: color,
	accent: color,
	onAccent: color,
	status: keyed(STATUS_NAMES, statusEntry),
	overlay: color,
	aliases: keyed(ALIAS_NAMES, aliasValue)
};

export const playerThemeSchema = v.object({ version: v.literal(2), ...colorFields });

export const themeSchema = v.object({
	version: v.literal(2),
	...colorFields,
	radius: series,
	motion: v.object({
		easeOut: bezier,
		easeDrawer: bezier,
		durations: v.object({ fast: nonNegative, base: nonNegative, slow: nonNegative })
	})
});

/** The first problem of a failed parse, as a line for the user. */
export function describeIssue(issue: v.BaseIssue<unknown>, t: Translate = english): string {
	const path = v.getDotPath(issue);
	// Our own checks carry a dictionary key; valibot's built-in messages stay English.
	const message = issue.message === "theme.invalid_color" ? t(issue.message) : issue.message;
	return path ? `${path}: ${message}` : message;
}

const versionOf = (json: unknown) =>
	typeof json === "object" && json !== null && "version" in json ? json.version : undefined;

/** A full generator theme, version 1 (upgraded) or 2. */
export function parseThemeJson(
	text: string,
	t: Translate = english
): { ok: true; theme: Theme } | { ok: false; error: string } {
	let raw: unknown;
	try {
		raw = JSON.parse(text);
	} catch {
		return { ok: false, error: t("theme.not_json") };
	}
	if (versionOf(raw) === 1) {
		const old = parseThemeJsonV1(text, t);
		return old.ok ? { ok: true, theme: upgradeTheme(old.theme) } : old;
	}
	const result = v.safeParse(themeSchema, raw);
	if (result.success) return { ok: true, theme: result.output as Theme };
	return { ok: false, error: describeIssue(result.issues[0], t) };
}
