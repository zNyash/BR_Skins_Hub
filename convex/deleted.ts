import { v } from "convex/values";
import { linksOf } from "./lib/sources";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { forgetPlayer, logActivity } from "./lib/activity";
import { SELF_DELETE_PURGE_DAYS } from "./lib/autoProfile";
import { DAY_MS } from "./lib/time";
import { fail, serverMutation, staffMutation, staffQuery } from "./lib/functions";
import { deleteRelations } from "./lib/relations";
import { clearDeviceLinks } from "./lib/setupLinks";
import { deleteCounter } from "./lib/counters";
import { deleteDescription } from "./lib/descriptions";
import { deviceImages, restoreError } from "./lib/devices";
import { live } from "./lib/live";
import { imageUrls } from "./lib/skinRequests";

// The Owner's Deleted page: everything deleted (by anyone), to restore or delete for good.

const table = v.union(v.literal("players"), v.literal("skins"), v.literal("devices"));
type Table = "players" | "skins" | "devices";
const TARGET_TYPE = { players: "player", skins: "skin", devices: "device" } as const;

/** The details of a line about a restore or a delete for good. */
function deletedTarget(t: Table, doc: { _id: Id<Table>; name: string }) {
	return {
		target_type: TARGET_TYPE[t],
		target_id: doc._id as string,
		target_name: doc.name,
		...(t === "players" && { player_id: doc._id as Id<"players"> })
	};
}

export const list = staffQuery("deleted.manage")({
	args: {},
	handler: async (ctx) => {
		const deleted = async (t: Table) =>
			(await ctx.db.query(t).collect())
				.filter((d) => d.deleted_at !== undefined)
				.map((d) => ({
					_id: d._id as string,
					name: d.name,
					deleted_at: d.deleted_at!,
					deleted_by: d.deleted_by ?? null,
					deleted_self: "deleted_self" in d && d.deleted_self === true
				}))
				.sort((a, b) => b.deleted_at - a.deleted_at);
		return {
			players: await deleted("players"),
			skins: await deleted("skins"),
			devices: await deleted("devices")
		};
	}
});

async function deletedDoc(ctx: MutationCtx, t: Table, id: string) {
	const docId = ctx.db.normalizeId(t, id) ?? fail(404, "errors.not_found");
	const doc = await ctx.db.get(docId);
	if (!doc || doc.deleted_at === undefined) fail(404, "errors.deleted.not_deleted");
	return doc;
}

export const restore = staffMutation("deleted.manage")({
	args: { table, id: v.string() },
	handler: async (ctx, { table: t, id }) => {
		const doc = await deletedDoc(ctx, t, id);
		if (t === "devices") {
			const device = doc as Doc<"devices">;
			const problem = restoreError(device, live(await ctx.db.query("devices").collect()));
			if (problem) fail(problem.status, problem.key, problem.params);
		}
		// Everything else stayed in place while it was deleted, so this is all a restore needs.
		await ctx.db.patch(doc._id, {
			deleted_at: undefined,
			deleted_by: undefined,
			...(t === "players" && { deleted_self: undefined })
		});
		// Setup cards that typed this device's model can link to it again.
		if (t === "devices") await ctx.scheduler.runAfter(0, internal.setupLinks.relinkAll, {});
		await logActivity(ctx, ctx.actorOsuId, {
			area: t,
			action: "restored",
			...deletedTarget(t, doc)
		});
	}
});

/** Deletes a player for good with their skin links, counter, requests and messages. Returns the
 * request screenshots for the caller to trash on UploadThing. */
async function purgePlayer(ctx: MutationCtx, player: Doc<"players">) {
	await deleteRelations(ctx.db, { player: player._id });
	await deleteCounter(ctx, { player: player._id });
	await deleteDescription(ctx, player._id);
	const requests = await ctx.db
		.query("skinRequests")
		.withIndex("by_player", (q) => q.eq("player_id", player._id))
		.collect();
	const inbox = await ctx.db
		.query("inbox")
		.withIndex("by_recipient", (q) => q.eq("osu_id", player.osu_id))
		.collect();
	const themes = await ctx.db
		.query("playerThemes")
		.withIndex("by_player", (q) => q.eq("player_id", player._id))
		.collect();
	for (const row of [...requests, ...inbox, ...themes]) await ctx.db.delete(row._id);
	await forgetPlayer(ctx, player._id);
	await ctx.db.delete(player._id);
	return { images: requests.flatMap((r) => imageUrls(r.images)) };
}

/** Daily, from the Vercel cron: pages their players deleted, once the 60 days are up. Pages staff
 * deleted wait for the Owner. */
export const purgeExpiredSelfDeleted = serverMutation({
	args: {},
	handler: async (ctx) => {
		const cutoff = Date.now() - SELF_DELETE_PURGE_DAYS * DAY_MS;
		const expired = (await ctx.db.query("players").collect()).filter(
			(p) => p.deleted_self === true && p.deleted_at !== undefined && p.deleted_at < cutoff
		);
		const images: string[] = [];
		for (const player of expired) images.push(...(await purgePlayer(ctx, player)).images);
		return { images, count: expired.length };
	}
});

/** The old hard delete. Returns the files the API route trashes (skins: .osk and images). */
export const purge = staffMutation("deleted.manage")({
	args: { table, id: v.string() },
	handler: async (ctx, { table: t, id }) => {
		const doc = await deletedDoc(ctx, t, id);
		// Before the delete, so a purged player's name comes off this line too.
		await logActivity(ctx, ctx.actorOsuId, {
			area: t,
			action: "purged",
			...deletedTarget(t, doc)
		});
		if (t === "skins") {
			await deleteRelations(ctx.db, { skin: doc._id as Id<"skins"> });
			await deleteCounter(ctx, { skin: doc._id as Id<"skins"> });
			await ctx.db.delete(doc._id);
			const skin = doc as Doc<"skins">;
			return {
				images: skin.preview_images,
				download_urls: linksOf(skin)
			};
		}
		if (t === "players") {
			const { images } = await purgePlayer(ctx, doc as Doc<"players">);
			return { images, download_urls: [] as string[] };
		}
		await clearDeviceLinks(ctx.db, doc._id as Id<"devices">);
		await ctx.db.delete(doc._id);
		await ctx.scheduler.runAfter(0, internal.setupLinks.relinkAll, {});
		return { images: deviceImages(doc as Doc<"devices">), download_urls: [] as string[] };
	}
});
