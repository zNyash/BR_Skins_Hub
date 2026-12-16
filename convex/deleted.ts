import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { fail, staffMutation, staffQuery } from "./lib/functions";
import { deleteRelations } from "./lib/relations";
import { clearDeviceLinks } from "./lib/setupLinks";
import { deleteCounter } from "./lib/counters";
import { restoreError } from "./lib/devices";
import { live } from "./lib/live";
import { imageUrls } from "./lib/skinRequests";

// The Owner's Deleted page: everything deleted (by anyone), to restore or delete for good.

const table = v.union(v.literal("players"), v.literal("skins"), v.literal("devices"));
type Table = "players" | "skins" | "devices";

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
					deleted_by: d.deleted_by ?? null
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
		await ctx.db.patch(doc._id, { deleted_at: undefined, deleted_by: undefined });
		// Setup cards that typed this device's model can link to it again.
		if (t === "devices") await ctx.scheduler.runAfter(0, internal.setupLinks.relinkAll, {});
	}
});

/** The old hard delete. Returns the files the API route trashes (skins: .osk and images). */
export const purge = staffMutation("deleted.manage")({
	args: { table, id: v.string() },
	handler: async (ctx, { table: t, id }) => {
		const doc = await deletedDoc(ctx, t, id);
		if (t === "skins") {
			await deleteRelations(ctx.db, { skin: doc._id as Id<"skins"> });
			await deleteCounter(ctx, { skin: doc._id as Id<"skins"> });
			await ctx.db.delete(doc._id);
			const skin = doc as { preview_images: string[]; download_url: string };
			return { images: skin.preview_images, download_url: skin.download_url };
		}
		if (t === "players") {
			await deleteRelations(ctx.db, { player: doc._id as Id<"players"> });
			await deleteCounter(ctx, { player: doc._id as Id<"players"> });
			const requests = await ctx.db
				.query("skinRequests")
				.withIndex("by_player", (q) => q.eq("player_id", doc._id as Id<"players">))
				.collect();
			const inbox = await ctx.db
				.query("inbox")
				.withIndex("by_recipient", (q) => q.eq("osu_id", (doc as Doc<"players">).osu_id))
				.collect();
			for (const row of [...requests, ...inbox]) await ctx.db.delete(row._id);
			await ctx.db.delete(doc._id);
			return { images: requests.flatMap((r) => imageUrls(r.images)), download_url: null };
		}
		await clearDeviceLinks(ctx.db, doc._id as Id<"devices">);
		await ctx.db.delete(doc._id);
		await ctx.scheduler.runAfter(0, internal.setupLinks.relinkAll, {});
		const { image_url } = doc as { image_url?: string };
		return { images: image_url ? [image_url] : [], download_url: null };
	}
});
