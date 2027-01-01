import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { activityFields } from "./lib/activity";
import { accountProblemValidator, loginOutcomeValidator } from "./lib/autoProfile";
import { modValidator } from "./lib/playerSkins";
import { sourceValidator } from "./lib/sources";
import {
	deviceFields,
	deviceType,
	locale,
	playerBadge,
	playerLink,
	playerSetup,
	reportReason,
	reportStatus,
	reportTarget,
	requestImages,
	profileTab,
	roadmapFields,
	roadmapStage
} from "./validators";

export default defineSchema({
	/* ------- */
	/* Players */
	/* ------- */
	players: defineTable({
		name: v.string(),
		osu_id: v.number(),
		cover_url: v.optional(v.string()),
		/** osu!'s own avatar address, versioned (a.ppy.sh/<id>?<version>.png); saved on login. */
		avatar_url: v.optional(v.string()),
		hue: v.optional(v.number()),
		/** Scales the generated colors' chroma, 0 to 2. Missing = 1. Only used when the player has no theme. */
		chroma_scale: v.optional(v.number()),
		previous_usernames: v.optional(v.array(v.string())),
		/** Legacy: descriptions now live in playerDescriptions. Left until
		 * migrations:moveDescriptions runs. */
		description: v.optional(v.string()),
		bio: v.optional(v.string()),
		/** The owner's tab order. Missing or partial = default order (see resolveTabs). */
		tab_order: v.optional(v.array(profileTab)),
		links: v.optional(v.array(playerLink)),
		setup: v.optional(playerSetup),
		/** Legacy: views now count in playerViews. Left until migrations:moveCounters runs. */
		views: v.optional(v.number()),
		tags: v.optional(v.array(v.string())),
		badges: v.optional(v.array(playerBadge)),
		/** Last content change (edits, osu! syncs). Not bumped by views or skin assignments. */
		updated_at: v.optional(v.number()),
		/** The player's own last edit (profile, setup, skins): what "Recently active" sorts by.
		 * Logins, osu! syncs and admin edits don't touch it. */
		edited_at: v.optional(v.number()),
		synced_at: v.optional(v.number()),
		/** Soft delete: set by a delete; only the Owner sees the item afterwards. */
		deleted_at: v.optional(v.number()),
		deleted_by: v.optional(v.number()),
		/** The player deleted their own page: purged for good 60 days after deleted_at. */
		deleted_self: v.optional(v.boolean()),
		/** The player hid their page: public reads treat it as missing (see isPublic). */
		disabled_at: v.optional(v.number())
	}).index("by_osu_id", ["osu_id"]),

	/* ----- */
	/* Skins */
	/* ----- */
	skins: defineTable({
		name: v.string(),
		author: v.optional(v.string()),
		/** Where the .osk downloads from, main one first. Optional until migrations:skinSources runs. */
		sources: v.optional(v.array(sourceValidator)),
		/** An optional separate download with the skin's extra elements (other cursors, hitsounds…). */
		extras: v.optional(sourceValidator),
		/** Legacy: the single link before `sources`. Moved into it by migrations:skinSources. */
		download_url: v.optional(v.string()),
		/** Legacy: downloads now count in skinDownloads. Left until migrations:moveCounters runs. */
		download_count: v.optional(v.number()),
		preview_images: v.array(v.string()),
		/** The ThumbHash of each preview image, by position ("" for none yet): the blurry picture a
		 * card shows before the image loads. Kept in line with preview_images by alignHashes. */
		preview_hashes: v.optional(v.array(v.string())),
		tags: v.optional(v.array(v.string())),
		/** Legacy: the size of `download_url`; sizes now sit on each source. */
		download_size: v.optional(v.number()),
		/** Last content change. Not bumped by downloads or player assignments. */
		updated_at: v.optional(v.number()),
		/** Soft delete: set by a delete; only the Owner sees the item afterwards. */
		deleted_at: v.optional(v.number()),
		deleted_by: v.optional(v.number())
	}).index("by_name", ["name"]),

	/* ------------------------- */
	/* Player Skins Relation N:N */
	/* ------------------------- */
	playerSkins: defineTable({
		player_id: v.id("players"),
		skin_id: v.id("skins"),
		/** Lower shows first. Missing = falls back to date order (newest first). */
		position: v.optional(v.number()),
		hidden: v.optional(v.boolean()),
		main: v.optional(v.boolean()),
		mods: v.optional(v.array(modValidator))
	})
		.index("by_player", ["player_id"])
		.index("by_skin", ["skin_id"])
		.index("by_player_skin", ["player_id", "skin_id"]),

	/* -------- */
	/* Counters */
	/* -------- */
	/** Hit counters, kept apart from the documents they count: a view or a download then doesn't
	 * change the players or skins tables, so the cached queries that read those whole tables
	 * (the lists, a skin's author links) stay valid instead of re-reading everything. */
	playerViews: defineTable({ player_id: v.id("players"), count: v.number() }).index("by_player", [
		"player_id"
	]),
	skinDownloads: defineTable({ skin_id: v.id("skins"), count: v.number() }).index("by_skin", [
		"skin_id"
	]),
	/** A player's About text, the longest field a player has. Kept off the player row because
	 * the lists and skin pages read every player row and never show it. */
	playerDescriptions: defineTable({ player_id: v.id("players"), text: v.string() }).index(
		"by_player",
		["player_id"]
	),

	/* ------- */
	/* Devices */
	/* ------- */
	devices: defineTable({
		...deviceFields,
		/** Set only on tablets imported from OpenTabletDriver: config path without ".json", e.g. "Wacom/CTL-472". */
		otd_path: v.optional(v.string()),
		otd_sha: v.optional(v.string()),
		updated_at: v.optional(v.number()),
		/** Soft delete: set by a delete; only the Owner sees the item afterwards. */
		deleted_at: v.optional(v.number()),
		deleted_by: v.optional(v.number())
	})
		.index("by_otd_path", ["otd_path"])
		.index("by_type", ["type"]),

	ignoredModels: defineTable({
		type: deviceType,
		/** normalizeModel() of the typed model: the key setup groups use. */
		key: v.string(),
		label: v.string(),
		ignored_at: v.number()
	}).index("by_type_key", ["type", "key"]),

	deviceSync: defineTable({
		ran_at: v.number(),
		ok: v.boolean(),
		added: v.number(),
		updated: v.number(),
		skipped: v.array(v.string()),
		error: v.optional(v.string())
	}),

	/* ---------- */
	/* Auth Users */
	/* ---------- */
	authUsers: defineTable({
		osu_id: v.number(),
		username: v.string(),
		/** No longer read or written (the player is found by osu_id); left until old rows are cleared. */
		player_id: v.optional(v.id("players")),
		/** "Use my color across the site" turned off. Missing = on (the default). */
		site_hue_off: v.optional(v.boolean()),
		/** Show my theme on other players' pages too. Missing = off; needs site_hue_off off. */
		replace_others: v.optional(v.boolean()),
		/** The saved site language. Missing = follow the cookie or the browser. */
		locale: v.optional(locale)
	}).index("by_osu_id", ["osu_id"]),

	/* ------------- */
	/* Player themes */
	/* ------------- */
	/** A player's color theme as JSON text; the API route validates the content (32 KB at most). */
	playerThemes: defineTable({
		player_id: v.id("players"),
		theme: v.string(),
		/** Other players may copy it. */
		copyable: v.boolean(),
		/** Set by a copy, cleared by the copier's next save. */
		copied_from: v.optional(v.id("players")),
		updated_at: v.number(),
		updated_by: v.number()
	}).index("by_player", ["player_id"]),

	/* ------------ */
	/* Translations */
	/* ------------ */
	/** Fixes made on the Translations page. They go live by being published to src/lib/i18n/dict. */
	translations: defineTable({
		key: v.string(),
		locale,
		text: v.string(),
		/** The dictionary lines when the fix was made, to spot a line that changed since. */
		base_en: v.string(),
		base_pt: v.string(),
		/** The text last put in the publish pull request. */
		sent_text: v.optional(v.string()),
		updated_by: v.number(),
		updated_at: v.number(),
		/** The last 10 earlier versions, newest first. */
		history: v.array(v.object({ text: v.string(), by: v.number(), at: v.number() }))
	}).index("by_key_locale", ["key", "locale"]),

	/* ------- */
	/* Reports */
	/* ------- */
	/** A player reports a player, skin or device; Moderators and up resolve or dismiss it. */
	reports: defineTable({
		target_type: reportTarget,
		target_id: v.string(),
		reason: reportReason,
		note: v.optional(v.string()),
		reporter_osu_id: v.number(),
		status: reportStatus,
		resolution_note: v.optional(v.string()),
		handled_by: v.optional(v.number()),
		handled_at: v.optional(v.number())
	})
		.index("by_status", ["status"])
		.index("by_reporter_status", ["reporter_osu_id", "status"])
		.index("by_handled", ["handled_at"]),

	/* -------------- */
	/* Staff activity */
	/* -------------- */
	/** One line per staff action, never deleted; the time is _creationTime. Only staff queries may
	 * read it (convex/activity.ts). */
	staffActivity: defineTable(activityFields)
		.index("by_actor", ["actor_osu_id"])
		.index("by_area", ["area"])
		.index("by_actor_area", ["actor_osu_id", "area"])
		.index("by_target", ["target_id", "action"])
		.index("by_player", ["player_id"]),

	/* ----- */
	/* Roles */
	/* ----- */
	/** Admins and Moderators, given by the Owner (who comes from OWNER_OSU_ID, not this table). */
	roles: defineTable({
		osu_id: v.number(),
		role: v.union(v.literal("admin"), v.literal("moderator")),
		added_by: v.number()
	}).index("by_osu_id", ["osu_id"]),

	/* -------- */
	/* Sessions */
	/* -------- */
	/** One row per login; the cookie carries its _id. */
	sessions: defineTable({
		osu_id: v.number(),
		browser: v.optional(v.string()),
		os: v.optional(v.string()),
		city: v.optional(v.string()),
		country: v.optional(v.string()),
		/** Saved at most once a day. */
		last_used_at: v.number()
	}).index("by_osu_id", ["osu_id"]),

	/* -------------- */
	/* Skin requests  */
	/* -------------- */
	skinRequests: defineTable({
		player_id: v.id("players"), // the requester
		name: v.string(),
		author: v.optional(v.string()),
		download_url: v.string(),
		images: requestImages, // UploadThing URLs by slot
		created_at: v.number()
	}).index("by_player", ["player_id"]),

	// Screenshots a player uploaded and has not attached to a request yet: only these may be
	// stored on a request or deleted when a send fails. A row without a `url` holds the spot of an
	// upload still on its way.
	requestUploads: defineTable({
		url: v.optional(v.string()),
		osu_id: v.number(),
		created_at: v.number()
	})
		.index("by_url", ["url"])
		.index("by_osu_id", ["osu_id"]),

	inbox: defineTable({
		osu_id: v.number(), // the recipient
		kind: v.union(
			v.literal("skin_request_approved"),
			v.literal("skin_request_declined"),
			v.literal("profile_created"),
			v.literal("signup_cap_reached"),
			v.literal("report_resolved"),
			v.literal("report_dismissed")
		),
		skin_name: v.optional(v.string()), // skin requests only
		target_name: v.optional(v.string()), // reports only; missing when the target was gone
		skin_id: v.optional(v.id("skins")), // approved only
		reason: v.optional(v.string()), // a declined request's reason, or the note on a handled report
		created_at: v.number(),
		read_at: v.optional(v.number())
	}).index("by_recipient", ["osu_id", "created_at"]),

	/* ------- */
	/* Sign-ups */
	/* ------- */
	/** One row, the Owner's Sign-ups switches. A missing row or field means on. */
	siteSettings: defineTable({
		auto_profiles_off: v.optional(v.boolean()),
		logins_off: v.optional(v.boolean())
	}),

	/** One row per osu! login, for the hourly cap now and the analytics later. */
	loginEvents: defineTable({
		osu_id: v.number(),
		at: v.number(),
		/** No earlier row for this osu! id. */
		first: v.boolean(),
		outcome: loginOutcomeValidator,
		problem: v.optional(accountProblemValidator)
	})
		.index("by_outcome_at", ["outcome", "at"])
		.index("by_osu_id", ["osu_id"]),

	/* ------- */
	/* Roadmap */
	/* ------- */
	roadmapCards: defineTable({
		...roadmapFields,
		/** Only meaningful on top-level cards; children follow their top-level card. */
		stage: roadmapStage,
		parent_id: v.optional(v.id("roadmapCards")),
		/** Order among siblings: lower first, fractional so a move is one write. */
		rank: v.number(),
		done_at: v.optional(v.number()),
		created_at: v.number(),
		shipped_at: v.optional(v.number())
	})
		.index("by_parent", ["parent_id", "rank"])
		.index("by_stage", ["stage", "rank"])
});
