import { sourceInput } from "./lib/sources";
import { v } from "convex/values";
import { SIZES, STAGES } from "./lib/roadmap";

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

export const locale = v.union(v.literal("en"), v.literal("pt"));

export const profileTab = v.union(v.literal("skins"), v.literal("about"), v.literal("setup"));

/** The badges an admin can give, for what the player did for the site. Order = display order. */
export const BADGE_IDS = [
	"maintainer",
	"contributor",
	"bug_hunter",
	"supporter",
	"translator"
] as const;
export const badgeId = v.union(...BADGE_IDS.map((id) => v.literal(id)));
/** `tier` (1 and up) grades a badge, e.g. Supporter III; missing = no tiers shown. */
export const playerBadge = v.object({ id: badgeId, tier: v.optional(v.number()) });

export const playerFields = {
	name: v.optional(v.string()),
	cover_url: v.optional(v.string()),
	/** null clears it (JSON drops undefined, so null is how "remove" reaches Convex). */
	hue: v.optional(v.union(v.number(), v.null())),
	description: v.optional(v.string()),
	bio: v.optional(v.string()),
	previous_usernames: v.optional(v.array(v.string())),
	links: v.optional(v.array(playerLink)),
	tags: v.optional(v.array(v.string())),
	badges: v.optional(v.array(playerBadge))
};

export const skinFields = {
	name: v.string(),
	author: v.optional(v.string()),
	sources: v.array(sourceInput),
	extras: v.optional(sourceInput),
	preview_images: v.array(v.string()),
	preview_hashes: v.optional(v.array(v.string())),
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

/** One color a mouse or keyboard comes in. The first is the default; its photo is `image_url`. */
export const deviceColor = v.object({ name: v.string(), image_url: v.optional(v.string()) });

export const deviceFields = {
	name: v.string(),
	type: deviceType,
	full_w: v.optional(v.number()),
	full_h: v.optional(v.number()),
	image_url: v.optional(v.string()),
	/** Mice and keyboards only. Players pick one when there are two or more. A color without a
	 * photo shows the default one. */
	colors: v.optional(v.array(deviceColor))
};

/* ------------ */
/* Player setup */
/* ------------ */
// Lengths are in mm. Every field is optional: empty fields are dropped, and a card with
// nothing left is removed (see applySetupPatch).
/** One key a player presses: a recorded key, a mouse button or a typed name ("Pen tap"). */
export const keybind = v.object({
	kind: v.union(v.literal("key"), v.literal("mouse"), v.literal("text")),
	label: v.string()
});

export const keyboardCard = v.object({
	model: v.optional(v.string()),
	device_id: v.optional(v.id("devices")),
	link: v.optional(v.literal("manual")),
	ignored: v.optional(v.literal(true)),
	/** One of the linked device's color names, or typed. A name the device doesn't list is ignored. */
	color: v.optional(v.string()),
	switch: v.optional(v.string()),
	actuation: v.optional(v.number()),
	rapid_trigger: v.optional(
		v.union(v.literal("enabled"), v.literal("disabled"), v.literal("unsupported"))
	),
	/** Only shown when rapid_trigger is "enabled", but kept so toggling RT doesn't lose it. */
	rt_press: v.optional(v.number()),
	/** Set = press and release are shown separately. */
	rt_release: v.optional(v.number()),
	/** Keyed by game mode so taiko/mania sets can join later. osu! has up to 2 keys. */
	keybinds: v.optional(v.object({ osu: v.optional(v.array(keybind)) }))
});

export const tabletCard = v.object({
	model: v.optional(v.string()),
	device_id: v.optional(v.id("devices")),
	link: v.optional(v.literal("manual")),
	ignored: v.optional(v.literal(true)),
	area_w: v.optional(v.number()),
	area_h: v.optional(v.number()),
	center_x: v.optional(v.number()),
	center_y: v.optional(v.number()),
	full_w: v.optional(v.number()),
	full_h: v.optional(v.number()),
	/** Degrees, as OpenTabletDriver stores it. */
	rotation: v.optional(v.number()),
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
	device_id: v.optional(v.id("devices")),
	link: v.optional(v.literal("manual")),
	ignored: v.optional(v.literal(true)),
	/** One of the linked device's color names, or typed. A name the device doesn't list is ignored. */
	color: v.optional(v.string()),
	dpi: v.optional(v.number()),
	polling_hz: v.optional(v.number())
});

export const monitorCard = v.object({
	model: v.optional(v.string()),
	device_id: v.optional(v.id("devices")),
	link: v.optional(v.literal("manual")),
	ignored: v.optional(v.literal(true)),
	refresh_hz: v.optional(v.number()),
	res_w: v.optional(v.number()),
	res_h: v.optional(v.number()),
	size_in: v.optional(v.number())
});

export const inGameCard = v.object({
	/** The player's main osu! client; it decides which frame limiter options there are. */
	client: v.optional(v.union(v.literal("lazer"), v.literal("stable"))),
	sensitivity: v.optional(v.number()),
	raw_input: v.optional(v.boolean()),
	cursor_size: v.optional(v.number()),
	frame_limiter: v.optional(v.string()),
	audio_offset_ms: v.optional(v.number())
});

export const pcCard = v.object({
	os: v.optional(v.string()),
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

export const setupPatchFields = {
	main_input: v.optional(v.union(mainInput, v.null())),
	keyboard: v.optional(v.union(keyboardCard, v.null())),
	tablet: v.optional(v.union(tabletCard, v.null())),
	mouse: v.optional(v.union(mouseCard, v.null())),
	monitor: v.optional(v.union(monitorCard, v.null())),
	in_game: v.optional(v.union(inGameCard, v.null())),
	pc: v.optional(v.union(pcCard, v.null()))
};

/* ------- */
/* Roadmap */
/* ------- */

export const roadmapStage = v.union(...STAGES.map((s) => v.literal(s)));
export const roadmapSize = v.union(...SIZES.map((s) => v.literal(s)));

/** Every editable field of a roadmap card; the table adds parent, rank and dates. */
export const roadmapFields = {
	title: v.string(),
	summary: v.optional(v.string()),
	notes: v.optional(v.string()),
	size: v.optional(roadmapSize),
	spec: v.optional(v.string()),
	plan: v.optional(v.string()),
	pr: v.optional(v.number()),
	needs: v.optional(v.array(v.id("roadmapCards"))),
	done: v.optional(v.boolean()),
	show_inside: v.optional(v.boolean()),
	icon: v.optional(v.string())
};

/* ------- */
/* Reports */
/* ------- */
export const REPORT_REASONS = [
	"wrong_info",
	"inappropriate",
	"broken_download",
	"duplicate",
	"other"
] as const;
export const reportReason = v.union(...REPORT_REASONS.map((r) => v.literal(r)));
export const REPORT_TARGETS = ["player", "skin", "device"] as const;
export const reportTarget = v.union(...REPORT_TARGETS.map((t) => v.literal(t)));
export const reportStatus = v.union(
	v.literal("open"),
	v.literal("resolved"),
	v.literal("dismissed")
);

/* -------------- */
/* Skin requests  */
/* -------------- */
/** Screenshot URLs by slot; the two required slots are always there. */
export const requestImages = v.object({
	gameplay_1: v.string(),
	gameplay_2: v.optional(v.string()),
	song_select: v.string(),
	mods: v.optional(v.string()),
	result_top: v.optional(v.string()),
	result_bottom: v.optional(v.string())
});
