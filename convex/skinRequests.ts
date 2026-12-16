import { v } from "convex/values";
import { fail, serverMutation, serverQuery } from "./lib/functions";
import { ownPlayer } from "./lib/ownPlayer";
import { imageUrls, MAX_PENDING } from "./lib/skinRequests";
import { requestImages } from "./validators";

/** The signed-in player sends a request for a skin that isn't on the site yet. */
export const create = serverMutation({
	args: {
		actor_osu_id: v.number(),
		name: v.string(),
		author: v.optional(v.string()),
		download_url: v.string(),
		images: requestImages
	},
	handler: async (ctx, { actor_osu_id, ...fields }) => {
		const player = (await ownPlayer(ctx, actor_osu_id)) ?? fail(403, "errors.access.own_requests");
		const pending = await ctx.db
			.query("skinRequests")
			.withIndex("by_player", (q) => q.eq("player_id", player._id))
			.collect();
		if (pending.length >= MAX_PENDING) fail(409, "errors.request.limit");
		return await ctx.db.insert("skinRequests", {
			...fields,
			player_id: player._id,
			created_at: Date.now()
		});
	}
});

/** Deletes the player's own pending request and returns its image URLs for the caller to delete. */
export const cancel = serverMutation({
	args: { actor_osu_id: v.number(), id: v.string() },
	handler: async (ctx, { actor_osu_id, id }) => {
		const player = (await ownPlayer(ctx, actor_osu_id)) ?? fail(403, "errors.access.own_requests");
		const requestId = ctx.db.normalizeId("skinRequests", id);
		const request = requestId && (await ctx.db.get(requestId));
		if (!request || request.player_id !== player._id) fail(404, "errors.request.not_found");
		await ctx.db.delete(request._id);
		return imageUrls(request.images);
	}
});

/** The player's own pending requests, newest first. */
export const mine = serverQuery({
	args: { actor_osu_id: v.number() },
	handler: async (ctx, { actor_osu_id }) => {
		const player = await ownPlayer(ctx, actor_osu_id);
		if (!player) return [];
		const rows = await ctx.db
			.query("skinRequests")
			.withIndex("by_player", (q) => q.eq("player_id", player._id))
			.collect();
		return rows.sort((a, b) => b.created_at - a.created_at);
	}
});
