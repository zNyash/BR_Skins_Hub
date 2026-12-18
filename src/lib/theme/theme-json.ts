import { english, type Translate } from "$lib/i18n/english";
import * as v from "valibot";
import { parseColor } from "./color";
import { ALIAS_NAMES, LAYER_NAMES, PALETTE_NAMES, STATUS_NAMES, type Theme } from "./model";

const num = v.pipe(v.number(), v.finite());
const nonNegative = v.pipe(num, v.minValue(0));
const unit = v.pipe(num, v.minValue(0), v.maxValue(1));
// x must stay in 0-1 for a valid easing; y may overshoot.
const bezier = v.tuple([unit, num, unit, num]);
const cssColor = v.pipe(
	v.string(),
	v.check((s) => parseColor(s) !== null, "dashboard.theme.invalid_color")
);

const series = v.object({
	from: num,
	to: num,
	curve: bezier,
	round: v.pipe(num, v.gtValue(0)),
	pins: v.record(v.string(), num)
});

const chroma = v.variant("kind", [
	v.object({ kind: v.literal("fixed"), c: nonNegative }),
	v.object({ kind: v.literal("follow"), factor: nonNegative })
]);

const hueSource = v.variant("kind", [
	v.object({ kind: v.literal("page") }),
	v.object({ kind: v.literal("offset"), deg: num }),
	v.object({ kind: v.literal("fixed"), deg: num })
]);

const token = v.variant("kind", [
	v.object({
		kind: v.literal("derived"),
		l: v.pipe(num, v.minValue(0), v.maxValue(100)),
		chroma,
		hue: hueSource,
		alpha: v.optional(unit)
	}),
	v.object({ kind: v.literal("manual"), css: cssColor })
]);

const statusEntry = v.object({
	hue: num,
	linked: v.boolean(),
	color: token,
	on: v.nullable(token)
});

const aliasValue = v.union([
	v.object({ ref: v.picklist(PALETTE_NAMES) }),
	v.object({ custom: token })
]);

const keyed = <const K extends readonly string[], S extends v.GenericSchema>(keys: K, value: S) =>
	v.object(Object.fromEntries(keys.map((k) => [k, value])) as Record<K[number], S>);

// Everything a player can set; the generator adds radius and motion on top.
export const colorFields = {
	layers: v.object({
		l: series,
		chroma: v.union([v.object({ kind: v.literal("series"), series }), chroma]),
		hue: hueSource,
		overrides: v.partial(keyed(LAYER_NAMES, token))
	}),
	text: token,
	textMuted: token,
	accent: token,
	onAccent: token,
	status: keyed(STATUS_NAMES, statusEntry),
	overlay: token,
	aliases: keyed(ALIAS_NAMES, aliasValue)
};

const themeSchema = v.object({
	version: v.literal(1),
	...colorFields,
	radius: series,
	motion: v.object({
		easeOut: bezier,
		easeDrawer: bezier,
		durations: v.object({ fast: nonNegative, base: nonNegative, slow: nonNegative })
	})
});

/** The first problem of a failed parse, as a line for the user. */
export function describeIssue(issue: v.BaseIssue<unknown>, t: Translate): string {
	const path = v.getDotPath(issue);
	// Our own checks carry a dictionary key; valibot's built-in messages stay English.
	const message =
		issue.message === "dashboard.theme.invalid_color" ? t(issue.message) : issue.message;
	return path ? `${path}: ${message}` : message;
}

export function parseThemeJson(
	text: string,
	t: Translate = english
): { ok: true; theme: Theme } | { ok: false; error: string } {
	let raw: unknown;
	try {
		raw = JSON.parse(text);
	} catch {
		return { ok: false, error: t("dashboard.theme.not_json") };
	}
	const result = v.safeParse(themeSchema, raw);
	if (result.success) return { ok: true, theme: result.output as Theme };
	return { ok: false, error: describeIssue(result.issues[0], t) };
}
