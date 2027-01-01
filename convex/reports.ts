import { v } from "convex/values";
import type { QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { fail, serverMutation, staffMutation, staffQuery } from "./lib/functions";
import { logActivity } from "./lib/activity";
import { isLive } from "./lib/live";
import { nameOf } from "./lib/names";
import { MAX_OPEN_REPORTS, reasonsFor } from "./lib/reports";
import { reportReason, reportTarget } from "./validators";

type Target = Pick<Doc<"reports">, "target_type" | "target_id">;

/** The reported thing's name and page, or null when it's gone (deleted or never existed).
 * Devices have no public page: theirs is the dashboard editor. */
async function targetOf(ctx: QueryCtx, r: Target) {
	if (r.target_type === "skin") {
		const id = ctx.db.normalizeId("skins", r.target_id);
		const skin = id && (await ctx.db.get(id));
		return isLive(skin) ? { name: skin.name, path: `/skins/${skin._id}`, osu_id: null } : null;
	}
	if (r.target_type === "device") {
		const id = ctx.db.normalizeId("devices", r.target_id);
		const device = id && (await ctx.db.get(id));
		return isLive(device)
			? { name: device.name, path: `/dashboard/devices/${device._id}`, osu_id: null }
			: null;
	}
	const id = ctx.db.normalizeId("players", r.target_id);
	const player = id && (await ctx.db.get(id));
	return isLive(player)
		? { name: player.name, path: `/player/${player.osu_id}`, osu_id: player.osu_id }
		: null;
}

/** A report about this staff member's own page: they never see it or handle it (the reported
 * person is never told a report exists, or who filed it). */
async function isAbout(ctx: QueryCtx, r: Target, osu_id: number) {
	if (r.target_type !== "player") return false;
	const id = ctx.db.normalizeId("players", r.target_id);
	const player = id && (await ctx.db.get(id));
	return player?.osu_id === osu_id;
}

/** The open reports this staff member may see. */
async function openFor(ctx: QueryCtx, osu_id: number) {
	const rows = await ctx.db
		.query("reports")
		.withIndex("by_status", (q) => q.eq("status", "open"))
		.collect();
	const about = await Promise.all(rows.map((r) => isAbout(ctx, r, osu_id)));
	return rows.filter((_, i) => !about[i]);
}

const withDetails = (ctx: QueryCtx) => async (r: Doc<"reports">) => {
	const target = await targetOf(ctx, r);
	return {
		...r,
		target: target && { name: target.name, path: target.path },
		reporter_name: await nameOf(ctx, r.reporter_osu_id),
		handler_name: r.handled_by === undefined ? undefined : await nameOf(ctx, r.handled_by)
	};
};

/** Any signed-in person reports a player, a skin or a device. */
export const file = serverMutation({
	args: {
		actor_osu_id: v.number(),
		target_type: reportTarget,
		target_id: v.string(),
		reason: reportReason,
		note: v.optional(v.string())
	},
	handler: async (ctx, { actor_osu_id, note, ...args }) => {
		const target = await targetOf(ctx, args);
		if (!target) fail(404, "errors.report.target_gone");
		if (target.osu_id === actor_osu_id) fail(403, "errors.report.self");
		if (!reasonsFor(args.target_type).includes(args.reason)) fail(400, "errors.report.reason");
		const open = await ctx.db
			.query("reports")
			.withIndex("by_reporter_status", (q) =>
				q.eq("reporter_osu_id", actor_osu_id).eq("status", "open")
			)
			.collect();
		if (open.some((r) => r.target_type === args.target_type && r.target_id === args.target_id)) {
			fail(409, "errors.report.duplicate");
		}
		if (open.length >= MAX_OPEN_REPORTS) fail(429, "errors.report.too_many");
		const text = note?.trim();
		await ctx.db.insert("reports", {
			...args,
			...(text && { note: text }),
			reporter_osu_id: actor_osu_id,
			status: "open"
		});
	}
});

/** Open reports, oldest first. */
export const open = staffQuery("reports.review")({
	args: {},
	handler: async (ctx) => Promise.all((await openFor(ctx, ctx.actorOsuId)).map(withDetails(ctx)))
});

/** The last 100 handled reports, newest first. */
export const handled = staffQuery("reports.review")({
	args: {},
	handler: async (ctx) => {
		const rows = await ctx.db
			.query("reports")
			.withIndex("by_handled", (q) => q.gt("handled_at", 0))
			.order("desc")
			.take(100);
		const about = await Promise.all(rows.map((r) => isAbout(ctx, r, ctx.actorOsuId)));
		return Promise.all(rows.filter((_, i) => !about[i]).map(withDetails(ctx)));
	}
});

/** How many reports wait, for the sidebar pill and Home. */
export const openCount = staffQuery("reports.review")({
	args: {},
	handler: async (ctx) => (await openFor(ctx, ctx.actorOsuId)).length
});

/** Resolve or dismiss, and tell the reporter (never the reported person). */
export const decide = staffMutation("reports.review")({
	args: {
		id: v.string(),
		status: v.union(v.literal("resolved"), v.literal("dismissed")),
		note: v.optional(v.string())
	},
	handler: async (ctx, { id, status, note }) => {
		const reportId = ctx.db.normalizeId("reports", id) ?? fail(404, "errors.report.not_found");
		const report = await ctx.db.get(reportId);
		if (!report) fail(404, "errors.report.not_found");
		if (await isAbout(ctx, report, ctx.actorOsuId)) fail(403, "errors.report.about_you");
		if (report.status !== "open") fail(409, "errors.report.handled");
		const text = note?.trim();
		const now = Date.now();
		await ctx.db.patch(reportId, {
			status,
			...(text && { resolution_note: text }),
			handled_by: ctx.actorOsuId,
			handled_at: now
		});
		const target = await targetOf(ctx, report);
		await ctx.db.insert("inbox", {
			osu_id: report.reporter_osu_id,
			kind: status === "resolved" ? "report_resolved" : "report_dismissed",
			...(target && { target_name: target.name }),
			...(text && { reason: text }),
			created_at: now
		});
		const playerId =
			report.target_type === "player" ? ctx.db.normalizeId("players", report.target_id) : null;
		await logActivity(ctx, ctx.actorOsuId, {
			area: "reports",
			action: status,
			target_type: report.target_type,
			target_id: report.target_id,
			...(target && { target_name: target.name }),
			...(playerId && { player_id: playerId }),
			...(text && { note: text })
		});
	}
});
