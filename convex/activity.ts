import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { areaValidator, type Area } from "./lib/activity";
import { staffQuery } from "./lib/functions";
import { isLive } from "./lib/live";
import { nameOf } from "./lib/names";

// What staff did, for staff only. The writes are in lib/activity.ts.

type Line = Doc<"staffActivity">;

/** The log filtered by person, by area or by both, each through its own index. */
function linesFor(ctx: QueryCtx, actor: number | undefined, area: Area | undefined) {
	const log = ctx.db.query("staffActivity");
	if (actor !== undefined && area !== undefined) {
		return log.withIndex("by_actor_area", (q) => q.eq("actor_osu_id", actor).eq("area", area));
	}
	if (actor !== undefined) return log.withIndex("by_actor", (q) => q.eq("actor_osu_id", actor));
	if (area !== undefined) return log.withIndex("by_area", (q) => q.eq("area", area));
	return log;
}

/** A report about this person's own page: like on Reports, they never see it. */
async function isReportAbout(ctx: QueryCtx, line: Line, osuId: number) {
	if (line.area !== "reports" || !line.player_id) return false;
	return (await ctx.db.get(line.player_id))?.osu_id === osuId;
}

const TABLES = { player: "players", skin: "skins", device: "devices" } as const;

/** Whether the line's item still exists, so its name can link to it. */
async function targetIsLive(ctx: QueryCtx, { target_type, target_id }: Line) {
	if (!target_type || !target_id) return false;
	const id = ctx.db.normalizeId(TABLES[target_type], target_id);
	return id !== null && isLive(await ctx.db.get(id));
}

/** The log, newest first, a page at a time. */
export const list = staffQuery("activity.view")({
	args: {
		actor: v.optional(v.number()),
		area: v.optional(areaValidator),
		paginationOpts: paginationOptsValidator
	},
	handler: async (ctx, { actor, area, paginationOpts }) => {
		const result = await linesFor(ctx, actor, area).order("desc").paginate(paginationOpts);
		const about = await Promise.all(
			result.page.map((line) => isReportAbout(ctx, line, ctx.actorOsuId))
		);
		const visible = result.page.filter((_, i) => !about[i]);
		const page = await Promise.all(
			visible.map(async (line) => ({
				...line,
				actor_name: await nameOf(ctx, line.actor_osu_id),
				target_live: await targetIsLive(ctx, line)
			}))
		);
		return { page, isDone: result.isDone, continueCursor: result.continueCursor };
	}
});

/** Everyone with a line, people who left the team included, by name. */
export const people = staffQuery("activity.view")({
	args: {},
	handler: async (ctx) => {
		const found: { osu_id: number; name: string }[] = [];
		// Jumps from one person to the next, so it reads one row each however long the log is.
		let last = -1;
		for (;;) {
			const line = await ctx.db
				.query("staffActivity")
				.withIndex("by_actor", (q) => q.gt("actor_osu_id", last))
				.first();
			if (!line) break;
			last = line.actor_osu_id;
			found.push({ osu_id: last, name: await nameOf(ctx, last) });
		}
		return found.sort((a, b) => a.name.localeCompare(b.name));
	}
});

/** The newest line of one action on an item. */
function latest(ctx: QueryCtx, targetId: string, action: "added" | "edited") {
	return ctx.db
		.query("staffActivity")
		.withIndex("by_target", (q) => q.eq("target_id", targetId).eq("action", action))
		.order("desc")
		.first();
}

/** Who last edited an item, for its editor. */
export const lastEdit = staffQuery("content.edit")({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const line = await latest(ctx, id, "edited");
		return line && { name: await nameOf(ctx, line.actor_osu_id), at: line._creationTime };
	}
});

/** `synced`: the OpenTabletDriver sync added it, not a person. */
export type DeviceCredit = { added_by?: string; updated_by?: string; synced?: true };

/** Who added and last edited each device, for the device dialog. Devices nobody is known for are left out. */
export const deviceCredits = staffQuery("activity.credits")({
	args: { ids: v.array(v.id("devices")) },
	handler: async (ctx, { ids }) => {
		const credits: Record<string, DeviceCredit> = {};
		for (const id of ids) {
			const [device, added, edited] = await Promise.all([
				ctx.db.get(id),
				latest(ctx, id, "added"),
				latest(ctx, id, "edited")
			]);
			const synced = !added && device?.otd_path !== undefined;
			if (!added && !edited && !synced) continue;
			credits[id] = {
				...(added && { added_by: await nameOf(ctx, added.actor_osu_id) }),
				...(synced && { synced }),
				...(edited && { updated_by: await nameOf(ctx, edited.actor_osu_id) })
			};
		}
		return credits;
	}
});
