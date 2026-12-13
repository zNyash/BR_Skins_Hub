import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import { directDriveLink } from "./lib/links";
import { fail, serverMutation, serverQuery, staffMutation } from "./lib/functions";
import { setSkinPlayers } from "./lib/relations";
import { skinFields } from "./validators";
import type { Doc, Id } from "./_generated/dataModel";
import { authorParts } from "./lib/authors";
import { isLive, live } from "./lib/live";

function normalizeSkinId(ctx: QueryCtx, id: string): Id<"skins"> {
	return ctx.db.normalizeId("skins", id) ?? fail(404, "errors.skin.not_found");
}

// Without players, so the public listing stays small.
export const list = query({
	args: {},
	handler: async (ctx) => live(await ctx.db.query("skins").collect())
});

/** Every skin's download link, deleted skins included: a file one of them links must stay. */
export const downloadLinks = serverQuery({
	args: {},
	handler: async (ctx) => (await ctx.db.query("skins").collect()).map((s) => s.download_url)
});

export const listWithPlayers = query({
	args: {},
	handler: async (ctx) => {
		const [skins, relations, players] = await Promise.all([
			ctx.db.query("skins").collect(),
			ctx.db.query("playerSkins").collect(),
			ctx.db.query("players").collect()
		]);

		const playersById = new Map(live(players).map((p) => [p._id, p]));
		const relationsBySkin = new Map<Id<"skins">, Doc<"playerSkins">[]>();
		for (const r of relations) {
			relationsBySkin.set(r.skin_id, [...(relationsBySkin.get(r.skin_id) ?? []), r]);
		}

		return live(skins).map((skin) => ({
			...skin,
			players: (relationsBySkin.get(skin._id) ?? []).flatMap((r) => {
				const player = playersById.get(r.player_id);
				return player ? [{ ...player, position: r.position, hidden: r.hidden ?? false }] : [];
			})
		}));
	}
});

export const get = query({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const skinId = ctx.db.normalizeId("skins", id);
		const skin = skinId && (await ctx.db.get(skinId));
		if (!isLive(skin)) return null;

		const relations = await ctx.db
			.query("playerSkins")
			.withIndex("by_skin", (q) => q.eq("skin_id", skin._id))
			.collect();
		const players = await Promise.all(relations.map((r) => ctx.db.get(r.player_id)));

		// The author is free text; names in it that are players on the site link to them.
		const author_parts = skin.author
			? authorParts(skin.author, live(await ctx.db.query("players").collect()))
			: [];
		return { ...skin, players: players.filter(isLive), author_parts };
	}
});

export const upsert = staffMutation("content.edit")({
	args: {
		id: v.optional(v.string()),
		...skinFields,
		player_ids: v.optional(v.array(v.id("players")))
	},
	handler: async (ctx, { id, player_ids, ...rest }) => {
		const now = Date.now();
		const fields = { ...rest, download_url: directDriveLink(rest.download_url) };
		let skinId: Id<"skins">;

		if (id === undefined) {
			skinId = await ctx.db.insert("skins", { ...fields, download_count: 0, updated_at: now });
		} else {
			skinId = normalizeSkinId(ctx, id);
			const current = await ctx.db.get(skinId);
			if (!current) fail(404, "errors.skin.not_found");
			// A new link is a new file: its size is looked up again on the next visit.
			const size = current.download_url === fields.download_url ? {} : { download_size: undefined };
			await ctx.db.patch(skinId, { ...fields, ...size, updated_at: now });
		}

		if (player_ids) await setSkinPlayers(ctx.db, skinId, player_ids);
		return skinId;
	}
});

/** Saves the size the skin page looked up, unless the link changed in the meantime. */
export const setDownloadSize = serverMutation({
	args: { id: v.id("skins"), download_url: v.string(), size: v.number() },
	handler: async (ctx, { id, download_url, size }) => {
		const skin = await ctx.db.get(id);
		if (skin?.download_url === download_url) await ctx.db.patch(id, { download_size: size });
	}
});

export const incrementDownloads = serverMutation({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const skin = await ctx.db.get(normalizeSkinId(ctx, id));
		if (!skin) fail(404, "errors.skin.not_found");
		await ctx.db.patch(skin._id, { download_count: skin.download_count + 1 });
	}
});

export const remove = staffMutation("content.delete")({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const skinId = normalizeSkinId(ctx, id);
		const skin = await ctx.db.get(skinId);
		if (!isLive(skin)) fail(404, "errors.skin.not_found");
		// Soft: the files and player links stay, so the Owner can restore it (convex/deleted.ts).
		await ctx.db.patch(skinId, { deleted_at: Date.now(), deleted_by: ctx.actorOsuId });
	}
});
