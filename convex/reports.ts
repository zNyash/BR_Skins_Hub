import { v } from "convex/values";
import type { QueryCtx } from "./_generated/server";
import { fail, staffMutation, staffQuery } from "./lib/functions";
import { isLive } from "./lib/live";
import { reportReason, reportTarget } from "./validators";
import type { Doc } from "./_generated/dataModel";

/** The reported thing's name and page, or null when it's gone (deleted or never existed). */
async function targetOf(ctx: QueryCtx, r: Doc<"reports">) {
	if (r.target_type === "skin") {
		const id = ctx.db.normalizeId("skins", r.target_id);
		const skin = id && (await ctx.db.get(id));
		return isLive(skin) ? { name: skin.name, path: `/skins/${skin._id}` } : null;
	}
	const id = ctx.db.normalizeId("players", r.target_id);
	const player = id && (await ctx.db.get(id));
	return isLive(player) ? { name: player.name, path: `/player/${player.osu_id}` } : null;
}

const withTarget = (ctx: QueryCtx) => async (r: Doc<"reports">) => ({
	...r,
	target: await targetOf(ctx, r)
});

export const file = staffMutation("reports.file")({
	args: {
		target_type: reportTarget,
		target_id: v.string(),
		reason: reportReason,
		note: v.optional(v.string())
	},
	handler: async (ctx, args) => {
		if (!(await targetOf(ctx, { ...args, status: "open" } as Doc<"reports">))) {
			fail(404, "That isn't on the site anymore");
		}
		await ctx.db.insert("reports", {
			...args,
			reporter_osu_id: ctx.actorOsuId,
			status: "open"
		});
	}
});

/** The reports this person filed, newest first: a Moderator's view of what happened to them. */
export const mine = staffQuery("reports.file")({
	args: {},
	handler: async (ctx) => {
		const rows = await ctx.db
			.query("reports")
			.withIndex("by_reporter", (q) => q.eq("reporter_osu_id", ctx.actorOsuId))
			.order("desc")
			.take(50);
		return Promise.all(rows.map(withTarget(ctx)));
	}
});

/** Open reports for Admins and the Owner, oldest first. */
export const open = staffQuery("reports.review")({
	args: {},
	handler: async (ctx) => {
		const rows = await ctx.db
			.query("reports")
			.withIndex("by_status", (q) => q.eq("status", "open"))
			.collect();
		return Promise.all(rows.map(withTarget(ctx)));
	}
});

export const decide = staffMutation("reports.review")({
	args: {
		id: v.string(),
		status: v.union(v.literal("resolved"), v.literal("dismissed")),
		note: v.optional(v.string())
	},
	handler: async (ctx, { id, status, note }) => {
		const reportId = ctx.db.normalizeId("reports", id) ?? fail(404, "Report not found");
		const report = await ctx.db.get(reportId);
		if (!report) fail(404, "Report not found");
		if (report.status !== "open") fail(409, "That report was already handled");
		await ctx.db.patch(reportId, {
			status,
			...(note && { resolution_note: note }),
			handled_by: ctx.actorOsuId,
			handled_at: Date.now()
		});
	}
});
