import { v } from "convex/values";

export type DeviceType = (typeof DEVICE_TYPES)[number];

export const playerLink = v.object({
	type: v.union(
		v.literal("twitch"),
		v.literal("kick"),
		v.literal("twitter"),
		v.literal("youtube"),
		v.literal("github"),
		v.literal("discord"),
		v.literal("custom")
	),
	value: v.string()
});

/** The tabs of a player's profile page. */
export const profileTab = v.union(v.literal("skins"), v.literal("about"), v.literal("setup"));

/** Player fields an admin can edit. All optional: only the ones sent are changed. */
export const playerFields = {
	name: v.optional(v.string()),
	cover_url: v.optional(v.string()),
	/** null clears it (JSON drops undefined, so null is how "remove" reaches Convex). */
	hue: v.optional(v.union(v.number(), v.null())),
	description: v.optional(v.string()),
	bio: v.optional(v.string()),
	previous_usernames: v.optional(v.array(v.string())),
	links: v.optional(v.array(playerLink)),
	tags: v.optional(v.array(v.string()))
};

export const skinFields = {
	name: v.string(),
	author: v.optional(v.string()),
	download_url: v.string(),
	preview_images: v.array(v.string()),
	tags: v.optional(v.array(v.string()))
};

/* ------- */
/* Devices */
/* ------- */

export const DEVICE_TYPES = ["tablet", "keyboard", "mouse", "monitor"] as const;

export const deviceType = v.union(
	v.literal("tablet"),
	v.literal("keyboard"),
	v.literal("mouse"),
	v.literal("monitor")
);

/** Device fields an admin can edit. Sizes are the full active area in mm, tablets only. */
export const deviceFields = {
	name: v.string(),
	type: deviceType,
	full_w: v.optional(v.number()),
	full_h: v.optional(v.number()),
	image_url: v.optional(v.string())
};

/* ------------ */
/* Player setup */
/* ------------ */

// Lengths are in mm. Every field is optional: empty fields are dropped, and a card with
// nothing left is removed (see applySetupPatch).
export const keyboardCard = v.object({
	model: v.optional(v.string()),
	/** The catalog device this card is linked to. Cleared when that device is deleted. */
	device_id: v.optional(v.id("devices")),
	/** "manual" = the player chose to keep the typed model unlinked; auto-matching skips the card. */
	link: v.optional(v.literal("manual")),
	/** Hidden from the dashboard's "Setups to link" by an admin, until the player saves the card again. */
	ignored: v.optional(v.literal(true)),
	switch: v.optional(v.string()),
	actuation: v.optional(v.number()),
	rapid_trigger: v.optional(
		v.union(v.literal("enabled"), v.literal("disabled"), v.literal("unsupported"))
	),
	/** Only shown when rapid_trigger is "enabled", but kept so toggling RT doesn't lose it. */
	rt_press: v.optional(v.number()),
	/** Set = press and release are shown separately. */
	rt_release: v.optional(v.number())
});

export const tabletCard = v.object({
	model: v.optional(v.string()),
	/** The catalog device this card is linked to. Cleared when that device is deleted. */
	device_id: v.optional(v.id("devices")),
	/** "manual" = the player chose to keep the typed model unlinked; auto-matching skips the card. */
	link: v.optional(v.literal("manual")),
	/** Hidden from the dashboard's "Setups to link" by an admin, until the player saves the card again. */
	ignored: v.optional(v.literal(true)),
	area_w: v.optional(v.number()),
	area_h: v.optional(v.number()),
	center_x: v.optional(v.number()),
	center_y: v.optional(v.number()),
	full_w: v.optional(v.number()),
	full_h: v.optional(v.number()),
	/** Degrees, as OpenTabletDriver stores it. */
	rotation: v.optional(v.number()),
	/** The enabled OpenTabletDriver filters, imported from settings.json. `path` is the plugin type. */
	filters: v.optional(
		v.array(
			v.object({
				path: v.string(),
				settings: v.array(v.object({ property: v.string(), value: v.string() }))
			})
		)
	)
});

export const mouseCard = v.object({
	model: v.optional(v.string()),
	/** The catalog device this card is linked to. Cleared when that device is deleted. */
	device_id: v.optional(v.id("devices")),
	/** "manual" = the player chose to keep the typed model unlinked; auto-matching skips the card. */
	link: v.optional(v.literal("manual")),
	/** Hidden from the dashboard's "Setups to link" by an admin, until the player saves the card again. */
	ignored: v.optional(v.literal(true)),
	dpi: v.optional(v.number()),
	polling_hz: v.optional(v.number())
});

export const monitorCard = v.object({
	model: v.optional(v.string()),
	/** The catalog device this card is linked to. Cleared when that device is deleted. */
	device_id: v.optional(v.id("devices")),
	/** "manual" = the player chose to keep the typed model unlinked; auto-matching skips the card. */
	link: v.optional(v.literal("manual")),
	/** Hidden from the dashboard's "Setups to link" by an admin, until the player saves the card again. */
	ignored: v.optional(v.literal(true)),
	refresh_hz: v.optional(v.number()),
	res_w: v.optional(v.number()),
	res_h: v.optional(v.number()),
	size_in: v.optional(v.number())
});

export const inGameCard = v.object({
	sensitivity: v.optional(v.number()),
	raw_input: v.optional(v.boolean()),
	cursor_size: v.optional(v.number()),
	frame_limiter: v.optional(v.string()),
	audio_offset_ms: v.optional(v.number())
});

export const pcCard = v.object({
	cpu: v.optional(v.string()),
	gpu: v.optional(v.string()),
	motherboard: v.optional(v.string()),
	ram: v.optional(v.string()),
	cooler: v.optional(v.string()),
	storage: v.optional(
		v.array(
			v.object({
				kind: v.union(v.literal("nvme"), v.literal("sata_ssd"), v.literal("hdd")),
				name: v.string()
			})
		)
	)
});

const mainInput = v.union(v.literal("tablet"), v.literal("mouse"));

export const playerSetup = v.object({
	main_input: v.optional(mainInput),
	keyboard: v.optional(keyboardCard),
	tablet: v.optional(tabletCard),
	mouse: v.optional(mouseCard),
	monitor: v.optional(monitorCard),
	in_game: v.optional(inGameCard),
	pc: v.optional(pcCard)
});

/** A setup change: each card sent replaces the stored one; null removes it. */
export const setupPatchFields = {
	main_input: v.optional(v.union(mainInput, v.null())),
	keyboard: v.optional(v.union(keyboardCard, v.null())),
	tablet: v.optional(v.union(tabletCard, v.null())),
	mouse: v.optional(v.union(mouseCard, v.null())),
	monitor: v.optional(v.union(monitorCard, v.null())),
	in_game: v.optional(v.union(inGameCard, v.null())),
	pc: v.optional(v.union(pcCard, v.null()))
};
