import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { deviceFields, deviceType, playerLink, playerSetup, profileTab } from "./validators";

export default defineSchema({
	/* ------- */
	/* Players */
	/* ------- */
	players: defineTable({
		name: v.string(),
		osu_id: v.number(),
		cover_url: v.optional(v.string()),
		hue: v.optional(v.number()),
		previous_usernames: v.optional(v.array(v.string())),
		description: v.optional(v.string()),
		/** Plain text, at most 200 characters. Shown in the profile sidebar. */
		bio: v.optional(v.string()),
		/** The owner's tab order. Missing or partial = default order (see resolveTabs). */
		tab_order: v.optional(v.array(profileTab)),
		links: v.optional(v.array(playerLink)),
		/** Keyboard, tablet, mouse, monitor, in-game and PC cards for the Setup tab. */
		setup: v.optional(playerSetup),
		views: v.optional(v.number()),
		tags: v.optional(v.array(v.string())),
		/** Last content change (edits, osu! syncs). Not bumped by views or skin assignments. */
		updated_at: v.optional(v.number()),
		/** Last time name/cover/usernames were fetched from osu!. Missing = never synced. */
		synced_at: v.optional(v.number())
	}).index("by_osu_id", ["osu_id"]),

	/* ----- */
	/* Skins */
	/* ----- */
	skins: defineTable({
		name: v.string(),
		author: v.optional(v.string()),
		download_url: v.string(),
		download_count: v.number(),
		preview_images: v.array(v.string()),
		tags: v.optional(v.array(v.string())),
		/** Last content change. Not bumped by downloads or player assignments. */
		updated_at: v.optional(v.number())
	}).index("by_name", ["name"]),

	/* ------------------------- */
	/* Player Skins Relation N:N */
	/* ------------------------- */
	playerSkins: defineTable({
		player_id: v.id("players"),
		skin_id: v.id("skins"),
		/** Lower shows first. Missing = falls back to date order (newest first). */
		position: v.optional(v.number()),
		/** Hidden from the profile unless "Show hidden skins" is on. Missing = visible. */
		hidden: v.optional(v.boolean())
	})
		.index("by_player", ["player_id"])
		.index("by_skin", ["skin_id"])
		.index("by_player_skin", ["player_id", "skin_id"]),

	/* ------- */
	/* Devices */
	/* ------- */
	devices: defineTable({
		...deviceFields,
		/** Set only on tablets imported from OpenTabletDriver: config path without ".json", e.g. "Wacom/CTL-472". */
		otd_path: v.optional(v.string()),
		/** Git blob sha of that config file at the last import. */
		otd_sha: v.optional(v.string()),
		/** Last edit by an admin. Never set by the OTD sync. */
		updated_at: v.optional(v.number())
	})
		.index("by_otd_path", ["otd_path"])
		.index("by_type", ["type"]),

	/** Typed models the dashboard's "Setups to link" hides for every player ("Ignore forever"). */
	ignoredModels: defineTable({
		type: deviceType,
		/** normalizeModel() of the typed model: the key setup groups use. */
		key: v.string(),
		/** The group label when it was ignored, for showing it. */
		label: v.string(),
		ignored_at: v.number()
	}).index("by_type_key", ["type", "key"]),

	/** The last OpenTabletDriver sync's outcome (one row), shown on the Devices page. */
	deviceSync: defineTable({
		ran_at: v.number(),
		ok: v.boolean(),
		added: v.number(),
		updated: v.number(),
		/** OTD paths that failed to parse on this run. */
		skipped: v.array(v.string()),
		error: v.optional(v.string())
	}),

	/* ---------- */
	/* Auth Users */
	/* ---------- */
	authUsers: defineTable({
		osu_id: v.number(),
		username: v.string(),
		player_id: v.optional(v.id("players")),
		/** "Use my color across the site" turned off. Missing = on (the default). */
		site_hue_off: v.optional(v.boolean())
	}).index("by_osu_id", ["osu_id"])
});
