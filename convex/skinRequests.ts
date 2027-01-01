import { v } from "convex/values";
import type { MutationCtx } from "./_generated/server";
import { fail, serverMutation, serverQuery, staffMutation, staffQuery } from "./lib/functions";
import { logActivity } from "./lib/activity";
import { insertSkin } from "./lib/insertSkin";
import { isLive } from "./lib/live";
import { ownPlayer, requireOwnPlayer } from "./lib/players";
import { appendPlayerSkin } from "./lib/relations";
import {
	imageUrls,
	MAX_PENDING,
	MAX_REASON,
	MAX_TEXT,
	MAX_UNSENT_UPLOADS,
	MAX_URL
} from "./lib/skinRequests";
import { DAY_MS, HOUR_MS } from "./lib/time";
import { skinFields, requestImages } from "./validators";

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
		const player = await requireOwnPlayer(ctx, actor_osu_id, "errors.access.own_requests");
		if (
			fields.name.length > MAX_TEXT ||
			(fields.author?.length ?? 0) > MAX_TEXT ||
			fields.download_url.length > MAX_URL
		)
			fail(400, "errors.request.too_long");
		const pending = await ctx.db
			.query("skinRequests")
			.withIndex("by_player", (q) => q.eq("player_id", player._id))
			.collect();
		if (pending.length >= MAX_PENDING) fail(409, "errors.request.limit");

		// Every screenshot must be one this player uploaded and hasn't used yet.
		const claimed = [];
		for (const url of imageUrls(fields.images)) {
			const row = await uploadRow(ctx, url, actor_osu_id);
			if (!row) fail(400, "errors.request.bad_image");
			claimed.push(row._id);
		}
		for (const id of claimed) await ctx.db.delete(id);
		return await ctx.db.insert("skinRequests", {
			...fields,
			player_id: player._id,
			created_at: Date.now()
		});
	}
});

async function uploadRow(ctx: MutationCtx, url: string, osuId: number) {
	const rows = await ctx.db
		.query("requestUploads")
		.withIndex("by_url", (q) => q.eq("url", url))
		.collect();
	return rows.find((row) => row.osu_id === osuId) ?? null;
}

const uploadsOf = (ctx: MutationCtx, osuId: number) =>
	ctx.db
		.query("requestUploads")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osuId))
		.collect();

/** Holds a spot for each screenshot about to be uploaded, or 429 when the player has none left. */
export const reserveUploads = serverMutation({
	args: { osu_id: v.number(), count: v.number() },
	handler: async (ctx, { osu_id, count }) => {
		const now = Date.now();
		// An upload link works for an hour, so an older reservation will never be used.
		const taken = (await uploadsOf(ctx, osu_id)).filter(
			(row) => row.url !== undefined || row.created_at > now - HOUR_MS
		);
		if (taken.length + count > MAX_UNSENT_UPLOADS) fail(429, "errors.request.too_many_uploads");
		for (let i = 0; i < count; i++)
			await ctx.db.insert("requestUploads", { osu_id, created_at: now });
	}
});

/** Called by the upload route when a player's screenshot finishes uploading. */
export const recordUpload = serverMutation({
	args: { osu_id: v.number(), url: v.string() },
	handler: async (ctx, { osu_id, url }) => {
		const upload = { osu_id, url, created_at: Date.now() };
		const reserved = (await uploadsOf(ctx, osu_id)).find((row) => row.url === undefined);
		if (reserved) await ctx.db.patch(reserved._id, upload);
		else await ctx.db.insert("requestUploads", upload);
	}
});

/** Forgets uploads never sent in a request within a day, and returns their files to delete. */
export const purgeUnsentUploads = serverMutation({
	args: {},
	handler: async (ctx) => {
		const old = await ctx.db
			.query("requestUploads")
			.withIndex("by_creation_time", (q) => q.lt("_creationTime", Date.now() - DAY_MS))
			.take(500);
		for (const row of old) await ctx.db.delete(row._id);
		return old.flatMap((row) => row.url ?? []);
	}
});

/** Forgets the player's unclaimed uploads among `urls` and returns exactly those, safe to delete. */
export const discardUploads = serverMutation({
	args: { actor_osu_id: v.number(), urls: v.array(v.string()) },
	handler: async (ctx, { actor_osu_id, urls }) => {
		const discarded: string[] = [];
		for (const url of new Set(urls)) {
			const row = await uploadRow(ctx, url, actor_osu_id);
			if (!row) continue;
			await ctx.db.delete(row._id);
			discarded.push(url);
		}
		return discarded;
	}
});

/** Deletes the player's own pending request and returns its image URLs for the caller to delete. */
export const cancel = serverMutation({
	args: { actor_osu_id: v.number(), id: v.string() },
	handler: async (ctx, { actor_osu_id, id }) => {
		const player = await requireOwnPlayer(ctx, actor_osu_id, "errors.access.own_requests");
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

/** The request and its live requester, or 404: a request whose player is gone can't be handled. */
async function liveRequest(ctx: MutationCtx, id: string) {
	const requestId = ctx.db.normalizeId("skinRequests", id);
	const request = requestId && (await ctx.db.get(requestId));
	if (!request) fail(404, "errors.request.not_found");
	const player = await ctx.db.get(request.player_id);
	if (!isLive(player)) fail(404, "errors.request.not_found");
	return { request, player };
}

/** How many requests are waiting, for the dashboard nav's count. Same filter as `pending`. */
export const pendingCount = staffQuery("requests.handle")({
	args: {},
	handler: async (ctx) => {
		let count = 0;
		for (const row of await ctx.db.query("skinRequests").collect())
			if (isLive(await ctx.db.get(row.player_id))) count++;
		return count;
	}
});

/** Pending requests of live players, oldest first, for the dashboard. */
export const pending = staffQuery("requests.handle")({
	args: {},
	handler: async (ctx) => {
		const rows = await ctx.db.query("skinRequests").collect();
		const result = [];
		for (const row of rows.sort((a, b) => a.created_at - b.created_at)) {
			const player = await ctx.db.get(row.player_id);
			if (isLive(player))
				result.push({
					...row,
					player: { _id: player._id, name: player.name, osu_id: player.osu_id }
				});
		}
		return result;
	}
});

/** Whether the request is still waiting, from a live player; a moderator's .osk upload needs one. */
export const exists = staffQuery("requests.handle")({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const requestId = ctx.db.normalizeId("skinRequests", id);
		const request = requestId && (await ctx.db.get(requestId));
		return !!request && isLive(await ctx.db.get(request.player_id));
	}
});

/**
 * Creates the skin from the reviewed fields, links it to the requester, tells them and deletes the
 * request. Returns the request's images that were not kept, for the caller to delete.
 */
export const approve = staffMutation("requests.handle")({
	args: { id: v.string(), ...skinFields },
	handler: async (ctx, { id, ...fields }) => {
		const { request, player } = await liveRequest(ctx, id);
		// Previews can only be the request's own screenshots, each once.
		const own = new Set(imageUrls(request.images));
		const previews = new Set(fields.preview_images);
		if (
			previews.size !== fields.preview_images.length ||
			fields.preview_images.some((url) => !own.has(url))
		)
			fail(400, "errors.request.bad_image");

		const skinId = await insertSkin(ctx.db, fields);
		await appendPlayerSkin(ctx.db, player._id, skinId);
		await ctx.db.insert("inbox", {
			osu_id: player.osu_id,
			kind: "skin_request_approved",
			skin_name: fields.name,
			skin_id: skinId,
			created_at: Date.now()
		});
		await ctx.db.delete(request._id);
		await logActivity(ctx, ctx.actorOsuId, {
			area: "requests",
			action: "approved",
			target_type: "skin",
			target_id: skinId,
			target_name: fields.name,
			player_id: player._id,
			player_name: player.name
		});
		return {
			skin_id: skinId,
			unused_images: [...own].filter((url) => !previews.has(url))
		};
	}
});

/** Tells the requester no, with an optional reason, and deletes the request. Returns its image URLs. */
export const decline = staffMutation("requests.handle")({
	args: { id: v.string(), reason: v.optional(v.string()) },
	handler: async (ctx, { id, reason }) => {
		const text = reason?.trim() || undefined;
		if (text && text.length > MAX_REASON) fail(400, "errors.request.reason_too_long");
		const { request, player } = await liveRequest(ctx, id);
		await ctx.db.insert("inbox", {
			osu_id: player.osu_id,
			kind: "skin_request_declined",
			skin_name: request.name,
			...(text && { reason: text }),
			created_at: Date.now()
		});
		await ctx.db.delete(request._id);
		await logActivity(ctx, ctx.actorOsuId, {
			area: "requests",
			action: "declined",
			target_name: request.name,
			player_id: player._id,
			player_name: player.name,
			...(text && { note: text })
		});
		return imageUrls(request.images);
	}
});
