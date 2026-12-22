import { MAX_INTENSITY } from "$convex/lib/intensity";
import * as v from "valibot";
import { BADGE_IDS, REPORT_REASONS, REPORT_TARGETS } from "$convex/validators";
import { MODS } from "$convex/lib/playerSkins";
import { LINKABLE_CARDS } from "$convex/lib/setupLinks";
import { MAX_COLORS, MAX_COLOR_NAME } from "$convex/lib/devices";
import { MAX_SOURCES } from "$convex/lib/sources";
import { isHttpUrl, normalizeLink } from "$lib/links";
import type { Id } from "$convex/_generated/dataModel";
import { DESCRIPTION_MAX } from "$lib/limits";
import { MAX_OSK_BYTES } from "$lib/osk/osk";
import { normalizeTags } from "$lib/tags";
import type { TKey } from "$lib/i18n/dict";
import { tRequest } from "$lib/i18n/server";
import { parseThemeFile } from "$lib/theme/player-theme";

/** A message read when the check fails, so it's in that request's language. */
const msg = (key: TKey, params?: Record<string, string | number>) => (): string =>
	tRequest()(key, params);

const oneOf = (options: readonly string[]) =>
	msg("errors.field.one_of", { options: options.join(", ") });

/** Building blocks for request body schemas. Messages read as "<field> <message>". */

export const maxChars = (max: number) =>
	v.maxLength<string, number, () => string>(max, msg("errors.field.max_chars", { max }));

export const trimmedString = v.pipe(
	v.string(),
	v.trim(),
	v.minLength(1, msg("errors.field.required"))
);

export const httpUrl = v.pipe(
	v.string(),
	v.trim(),
	v.url(msg("errors.field.url")),
	v.check(isHttpUrl, msg("errors.field.url"))
);

/** A skin's download links, main one first. */
export const skinSources = v.pipe(
	v.array(v.object({ url: httpUrl })),
	v.minLength(1, msg("errors.field.required")),
	v.maxLength(MAX_SOURCES)
);

/** One screenshot URL per slot; the required slots must be there. */
export const requestImages = v.object({
	gameplay_1: httpUrl,
	gameplay_2: v.optional(httpUrl),
	song_select: httpUrl,
	mods: v.optional(httpUrl),
	result_top: v.optional(httpUrl),
	result_bottom: v.optional(httpUrl)
});

/** A ThumbHash per preview image, in base64 ("" for none). They're about 28 characters. */
export const previewHashes = v.array(
	v.pipe(v.string(), v.maxLength(64), v.regex(/^[A-Za-z0-9+/=]*$/))
);

export const osuId = v.pipe(
	v.number(msg("errors.field.osu_id")),
	v.integer(msg("errors.field.osu_id")),
	v.minValue(1, msg("errors.field.osu_id"))
);

export const convexId = v.pipe(v.string(), v.minLength(1, msg("errors.field.required")));

const hueDegrees = v.pipe(
	v.number(msg("errors.field.between", { min: 0, max: 360 })),
	v.integer(msg("errors.field.between", { min: 0, max: 360 })),
	v.minValue(0, msg("errors.field.between", { min: 0, max: 360 })),
	v.maxValue(360, msg("errors.field.between", { min: 0, max: 360 }))
);

export const hue = v.nullish(hueDegrees);
/** For a body that always names the hue; null clears it. */
export const requiredHue = v.nullable(hueDegrees);

/** A player theme as the editor sends it. Parsed here, and what comes out is the canonical JSON to store. */
export const themeBody = v.pipe(
	v.string(msg("errors.field.required")),
	v.rawTransform(({ dataset, addIssue, NEVER }) => {
		const parsed = parseThemeFile(dataset.value, tRequest());
		if (parsed.ok) return JSON.stringify(parsed.file.theme);
		addIssue({ message: parsed.error });
		return NEVER;
	})
);

/** 0 to 2, 1 being the site's own color strength. */
const intensityRange = msg("errors.field.between", { min: 0, max: MAX_INTENSITY });
export const chromaScale = v.pipe(
	v.number(intensityRange),
	v.minValue(0, intensityRange),
	v.maxValue(MAX_INTENSITY, intensityRange)
);

const playerLink = v.object({
	type: v.picklist(["twitch", "kick", "twitter", "youtube", "github", "discord", "custom"]),
	value: v.string()
});

/** Links exactly as stored, for comparing against: no trimming or normalizing. */
export const storedLinks = v.array(playerLink);

export const playerLinks = v.pipe(
	v.array(v.object({ ...playerLink.entries, value: v.pipe(v.string(), v.trim()) })),
	v.transform((list) => list.map(normalizeLink).filter((link) => link.value !== ""))
);

export const tags = v.pipe(v.array(v.string()), v.transform(normalizeTags));

/** One entry per badge; tier 1 and up, a whole number. */
export const badges = v.pipe(
	v.array(
		v.object({
			id: v.picklist(BADGE_IDS, msg("errors.field.known_badge")),
			tier: v.optional(
				v.pipe(
					v.number(),
					v.integer(msg("errors.field.whole_number")),
					v.minValue(1),
					v.maxValue(10)
				)
			)
		})
	),
	v.check(
		(list) => new Set(list.map((b) => b.id)).size === list.length,
		msg("errors.field.badge_twice")
	)
);

// The same skin twice would make the order ambiguous.
export const playerSkins = v.pipe(
	v.array(v.object({ id: convexId, hidden: v.boolean() })),
	v.check(
		(list) => new Set(list.map((s) => s.id)).size === list.length,
		msg("errors.field.skin_twice")
	)
);

export const bio = v.pipe(
	v.string(),
	v.trim(),
	v.maxLength(200, msg("errors.field.max_chars", { max: 200 }))
);

export const description = v.pipe(
	v.string(),
	v.maxLength(DESCRIPTION_MAX, msg("errors.field.max_chars", { max: DESCRIPTION_MAX }))
);

const PROFILE_TABS = ["skins", "about", "setup"] as const;

export const tabOrder = v.pipe(
	v.array(v.picklist(PROFILE_TABS, msg("errors.field.tabs_once"))),
	v.check(
		(tabs) => tabs.length === PROFILE_TABS.length && new Set(tabs).size === PROFILE_TABS.length,
		msg("errors.field.tabs_once")
	)
);

/* ------------ */
/* Player setup */
/* ------------ */
// Empty inputs arrive as "" or null and become undefined, so they're dropped instead of stored.

const setupText = v.pipe(
	v.nullish(
		v.pipe(v.string(), v.trim(), v.maxLength(100, msg("errors.field.max_chars", { max: 100 })))
	),
	v.transform((text) => text || undefined)
);

function setupNumber(min: number, max: number, integer = false) {
	const range = msg("errors.field.between", { min, max });
	return v.pipe(
		v.nullish(
			v.pipe(
				v.number(range),
				integer ? v.integer(msg("errors.field.whole_number")) : v.finite(range),
				v.minValue(min, range),
				v.maxValue(max, range)
			)
		),
		v.transform((n) => n ?? undefined)
	);
}

const mm = setupNumber(0.01, 4);
const tabletMm = setupNumber(0.01, 500);

const keybind = v.object({
	kind: v.picklist(["key", "mouse", "text"], oneOf(["key", "mouse", "text"])),
	label: v.pipe(
		v.string(),
		v.trim(),
		v.minLength(1, msg("errors.field.empty")),
		v.maxLength(20, msg("errors.field.max_chars", { max: 20 }))
	)
});

const deviceLink = {
	device_id: v.pipe(
		v.nullish(v.pipe(v.string(), v.trim())),
		v.transform((id) => (id || undefined) as Id<"devices"> | undefined)
	),
	link: v.pipe(
		v.nullish(v.literal("manual")),
		v.transform((l) => l ?? undefined)
	)
};

export const setupPatch = v.strictObject({
	main_input: v.nullish(v.picklist(["tablet", "mouse"])),
	keyboard: v.nullish(
		v.object({
			model: setupText,
			...deviceLink,
			color: setupText,
			switch: setupText,
			actuation: mm,
			rapid_trigger: v.pipe(
				v.nullish(v.picklist(["enabled", "disabled", "unsupported"])),
				v.transform((rt) => rt ?? undefined)
			),
			rt_press: mm,
			rt_release: mm,
			keybinds: v.pipe(
				v.nullish(
					v.object({
						osu: v.optional(
							v.pipe(v.array(keybind), v.maxLength(2, msg("errors.field.max_items", { max: 2 })))
						)
					})
				),
				v.transform((k) => (k?.osu?.length ? k : undefined))
			)
		})
	),
	tablet: v.nullish(
		v.object({
			model: setupText,
			...deviceLink,
			area_w: tabletMm,
			area_h: tabletMm,
			center_x: setupNumber(0, 500),
			center_y: setupNumber(0, 500),
			full_w: tabletMm,
			full_h: tabletMm,
			rotation: setupNumber(-360, 360),
			filters: v.optional(
				v.pipe(
					v.array(
						v.object({
							path: v.pipe(
								v.string(),
								v.trim(),
								v.minLength(1, msg("errors.field.required")),
								v.maxLength(200, msg("errors.field.max_chars", { max: 200 }))
							),
							settings: v.pipe(
								v.array(
									v.object({
										property: v.pipe(
											v.string(),
											v.maxLength(200, msg("errors.field.max_chars", { max: 200 }))
										),
										value: v.pipe(
											v.string(),
											v.maxLength(200, msg("errors.field.max_chars", { max: 200 }))
										)
									})
								),
								v.maxLength(50, msg("errors.field.max_items", { max: 50 }))
							)
						})
					),
					v.maxLength(20, msg("errors.field.max_items", { max: 20 }))
				)
			)
		})
	),
	mouse: v.nullish(
		v.object({
			model: setupText,
			...deviceLink,
			color: setupText,
			dpi: setupNumber(1, 100000, true),
			polling_hz: setupNumber(1, 10000, true)
		})
	),
	monitor: v.nullish(
		v.object({
			model: setupText,
			...deviceLink,
			refresh_hz: setupNumber(1, 1000),
			res_w: setupNumber(1, 10000, true),
			res_h: setupNumber(1, 10000, true),
			size_in: setupNumber(1, 100)
		})
	),
	in_game: v.nullish(
		v.object({
			client: v.pipe(
				v.nullish(v.picklist(["lazer", "stable"], oneOf(["lazer", "stable"]))),
				v.transform((c) => c ?? undefined)
			),
			sensitivity: setupNumber(0.01, 10),
			raw_input: v.pipe(
				v.nullish(v.boolean()),
				v.transform((on) => on ?? undefined)
			),
			cursor_size: setupNumber(0.01, 10),
			frame_limiter: setupText,
			audio_offset_ms: setupNumber(-1000, 1000, true)
		})
	),
	pc: v.nullish(
		v.object({
			os: setupText,
			cpu: setupText,
			gpu: setupText,
			motherboard: setupText,
			ram: setupText,
			cooler: setupText,
			storage: v.pipe(
				v.nullish(
					v.pipe(
						v.array(
							v.object({
								kind: v.picklist(["nvme", "sata_ssd", "hdd"], oneOf(["nvme", "sata_ssd", "hdd"])),
								name: setupText
							})
						),
						v.maxLength(8, msg("errors.field.max_items", { max: 8 }))
					)
				),
				// Rows without a name are dropped rather than rejected, like blank links.
				v.transform((rows) =>
					rows?.flatMap((row) => (row.name ? [{ kind: row.kind, name: row.name }] : []))
				)
			)
		})
	)
});

export const oskSize = v.pipe(
	v.number(msg("errors.field.bytes")),
	v.integer(msg("errors.field.bytes")),
	v.minValue(1, msg("errors.field.empty")),
	v.maxValue(MAX_OSK_BYTES, msg("errors.field.max_mb", { max: MAX_OSK_BYTES / 1024 / 1024 }))
);

const DEVICE_TYPES = ["tablet", "keyboard", "mouse", "monitor"] as const;
export const deviceType = v.picklist(DEVICE_TYPES, oneOf(DEVICE_TYPES));

export const deviceColors = v.pipe(
	v.array(
		v.object({
			name: v.pipe(trimmedString, maxChars(MAX_COLOR_NAME)),
			image_url: v.optional(httpUrl)
		})
	),
	v.maxLength(MAX_COLORS, msg("errors.field.max_items", { max: MAX_COLORS }))
);

export const positiveMm = v.optional(
	v.pipe(
		v.number(msg("errors.field.number")),
		v.check((n) => n > 0, msg("errors.field.positive"))
	)
);

const setupCardRefs = v.pipe(
	v.array(
		v.object({
			player_id: v.pipe(
				v.string(msg("errors.field.string")),
				v.minLength(1, msg("errors.field.empty"))
			),
			card: v.picklist(LINKABLE_CARDS, oneOf(LINKABLE_CARDS))
		}),
		msg("errors.field.list")
	),
	v.minLength(1, msg("errors.field.empty")),
	v.maxLength(500, msg("errors.field.max_items", { max: 500 }))
);

export const setupLinkBody = v.object({
	device_id: v.pipe(
		v.string(msg("errors.field.string")),
		v.minLength(1, msg("errors.field.empty"))
	),
	cards: setupCardRefs
});

export const setupIgnoreBody = v.object({ cards: setupCardRefs });

const linkableType = v.picklist(LINKABLE_CARDS, oneOf(LINKABLE_CARDS));

export const ignoreModelBody = v.object({
	type: linkableType,
	model: v.pipe(
		v.string(msg("errors.field.string")),
		v.trim(),
		v.minLength(1, msg("errors.field.empty"))
	)
});

export const unignoreModelBody = v.object({
	type: linkableType,
	key: v.pipe(v.string(msg("errors.field.string")), v.minLength(1, msg("errors.field.empty")))
});

/** A player's flags on one of their skins (profile "⋯" popover). Only the keys being changed. */
export const playerSkinPatch = v.strictObject({
	main: v.optional(v.boolean()),
	hidden: v.optional(v.boolean()),
	mods: v.optional(v.array(v.picklist(MODS)))
});

const DELETED_TABLES = ["players", "skins", "devices"] as const;
export const deletedTable = v.picklist(DELETED_TABLES, oneOf(DELETED_TABLES));

export const reportBody = v.object({
	target_type: v.picklist(REPORT_TARGETS, oneOf(REPORT_TARGETS)),
	target_id: v.pipe(v.string(), v.minLength(1, msg("errors.field.empty"))),
	reason: v.picklist(REPORT_REASONS, msg("errors.field.known_reason")),
	note: v.optional(
		v.pipe(v.string(), v.trim(), v.maxLength(500, msg("errors.field.max_chars", { max: 500 })))
	)
});

export const reportDecision = v.object({
	status: v.picklist(["resolved", "dismissed"], oneOf(["resolved", "dismissed"])),
	note: v.optional(
		v.pipe(v.string(), v.trim(), v.maxLength(500, msg("errors.field.max_chars", { max: 500 })))
	)
});

const LOCALES = ["en", "pt"] as const;
export const localeField = v.picklist(LOCALES, oneOf(LOCALES));

/** A line on the Translations page; the text is checked in Convex (empty, {placeholders}). */
export const translationBody = v.object({
	key: v.pipe(v.string(), v.minLength(1, msg("errors.field.required"))),
	locale: localeField,
	text: v.string()
});
export const translationLocaleBody = v.object({ locale: localeField });
export const translationRestoreBody = v.object({
	locale: localeField,
	index: v.pipe(v.number(), v.integer(), v.minValue(0))
});
