import { v, type Infer } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { reportTarget } from "../validators";
import { nameOf } from "./names";
import { sameValue } from "./setup";

/** The parts of the site staff work on, in the order the Activity page's filter lists them. */
export const AREAS = [
	"requests",
	"reports",
	"setups",
	"skins",
	"devices",
	"players",
	"team"
] as const;
export type Area = (typeof AREAS)[number];

const CONTENT_ACTIONS = ["added", "edited", "deleted", "restored", "purged"] as const;
/** What staff can do in each area. "purged" is deleted for good. */
export const ACTIONS = {
	requests: ["approved", "declined"],
	reports: ["resolved", "dismissed"],
	setups: ["linked", "ignored", "unignored"],
	skins: CONTENT_ACTIONS,
	devices: CONTENT_ACTIONS,
	players: [...CONTENT_ACTIONS, "theme_edited", "theme_removed", "sessions_ended"],
	team: ["role_given", "role_changed", "role_removed"]
} as const satisfies Record<Area, readonly string[]>;
export type Action<A extends Area = Area> = (typeof ACTIONS)[A][number];

export const areaValidator = v.union(...AREAS.map((area) => v.literal(area)));

/** What a line keeps besides who and what: the row's fields after `area` and `action`. */
const detailFields = {
	target_type: v.optional(reportTarget),
	target_id: v.optional(v.string()),
	/** The name at that time, so the line still reads after a rename or a delete. */
	target_name: v.optional(v.string()),
	/** The player the line is about (the requester on requests); forgetPlayer finds lines by it. */
	player_id: v.optional(v.id("players")),
	/** The requester. On every other line about a player, their name is `target_name`. */
	player_name: v.optional(v.string()),
	/** What an edit changed, as the stored field names. */
	fields: v.optional(v.array(v.string())),
	/** How many setup cards a link or an ignore touched; missing = a whole model. */
	count: v.optional(v.number()),
	/** The decline reason, or the note on a handled report. */
	note: v.optional(v.string()),
	role: v.optional(v.union(v.literal("admin"), v.literal("moderator")))
};

export const activityFields = {
	actor_osu_id: v.number(),
	area: areaValidator,
	action: v.string(),
	...detailFields
};

type Details = Infer<ReturnType<typeof v.object<typeof detailFields>>>;
/** An area with one of its own actions, plus the details. */
export type ActivityEntry = { [A in Area]: { area: A; action: Action<A> } }[Area] & Details;

/** Missing, null, "" and [] all read as "nothing there". */
function isEmpty(value: unknown): boolean {
	return value == null || value === "" || (Array.isArray(value) && value.length === 0);
}

/** The fields a save changes. An undefined one was left out of the save, so it stays as it was. */
export function changedFields(
	before: Record<string, unknown>,
	after: Record<string, unknown>
): string[] {
	return Object.keys(after).filter((key) => {
		if (after[key] === undefined) return false;
		if (isEmpty(before[key]) && isEmpty(after[key])) return false;
		return !sameValue(before[key], after[key]);
	});
}

/** Writes one line, in the same transaction as the action it's about. */
export async function logActivity(ctx: MutationCtx, actorOsuId: number, entry: ActivityEntry) {
	await ctx.db.insert("staffActivity", { actor_osu_id: actorOsuId, ...entry });
}

/** Staff changing someone's page. On their own page they're a player like any other: no line. */
export async function logPlayerEdit(
	ctx: MutationCtx,
	actorOsuId: number,
	player: Doc<"players">,
	action: "edited" | "theme_edited" | "theme_removed",
	fields?: string[]
) {
	if (player.osu_id === actorOsuId) return;
	await logActivity(ctx, actorOsuId, {
		area: "players",
		action,
		...playerTarget(player),
		...(fields && { fields })
	});
}

/** The details of a line whose subject is a player. */
export function playerTarget(player: Doc<"players">) {
	return {
		target_type: "player" as const,
		target_id: player._id as string,
		target_name: player.name,
		player_id: player._id
	};
}

/** A line about a person: their page when they have one, else just their name. */
export async function personTarget(ctx: MutationCtx, osu_id: number) {
	const player = await ctx.db
		.query("players")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
		.unique();
	return player ? playerTarget(player) : { target_name: await nameOf(ctx, osu_id) };
}

/** Takes a player's name off every line about them, when their page is deleted for good. */
export async function forgetPlayer(ctx: MutationCtx, playerId: Id<"players">) {
	const lines = await ctx.db
		.query("staffActivity")
		.withIndex("by_player", (q) => q.eq("player_id", playerId))
		.collect();
	for (const line of lines) {
		await ctx.db.patch(line._id, {
			player_name: undefined,
			...(line.target_type === "player" && { target_name: undefined })
		});
	}
}
