import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import { directDriveLink } from "./lib/links";
import { adminMutation, fail, serverMutation } from "./lib/functions";
import { deleteRelations, setSkinPlayers } from "./lib/relations";
import { skinFields } from "./validators";
import type { Doc, Id } from "./_generated/dataModel";
import { authorParts } from "./lib/authors";

function normalizeSkinId(ctx: QueryCtx, id: string): Id<"skins"> {
	return ctx.db.normalizeId("skins", id) ?? fail(404, "Skin not found");
}

// Without players, so the public listing stays small.
export const list = query({
	args: {},
	handler: (ctx) => ctx.db.query("skins").collect()
});

export const listWithPlayers = query({
	args: {},
	handler: async (ctx) => {
		const [skins, relations, players] = await Promise.all([
			ctx.db.query("skins").collect(),
			ctx.db.query("playerSkins").collect(),
			ctx.db.query("players").collect()
		]);

		const playersById = new Map(players.map((p) => [p._id, p]));
		const relationsBySkin = new Map<Id<"skins">, Doc<"playerSkins">[]>();
		for (const r of relations) {
			relationsBySkin.set(r.skin_id, [...(relationsBySkin.get(r.skin_id) ?? []), r]);
		}

		return skins.map((skin) => ({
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
		if (!skin) return null;

		const relations = await ctx.db
			.query("playerSkins")
			.withIndex("by_skin", (q) => q.eq("skin_id", skin._id))
			.collect();
		const players = await Promise.all(relations.map((r) => ctx.db.get(r.player_id)));

		// The author is free text; names in it that are players on the site link to them.
		const author_parts = skin.author
			? authorParts(skin.author, await ctx.db.query("players").collect())
			: [];
		return { ...skin, players: players.filter((p) => p !== null), author_parts };
	}
});

export const upsert = adminMutation({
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
			if (!(await ctx.db.get(skinId))) fail(404, "Skin not found");
			await ctx.db.patch(skinId, { ...fields, updated_at: now });
		}

		if (player_ids) await setSkinPlayers(ctx.db, skinId, player_ids);
		return skinId;
	}
});

export const incrementDownloads = serverMutation({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const skin = await ctx.db.get(normalizeSkinId(ctx, id));
		if (!skin) fail(404, "Skin not found");
		await ctx.db.patch(skin._id, { download_count: skin.download_count + 1 });
	}
});

export const remove = adminMutation({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const skinId = normalizeSkinId(ctx, id);
		const skin = await ctx.db.get(skinId);
		if (!skin) fail(404, "Skin not found");

		await deleteRelations(ctx.db, { skin: skinId });
		await ctx.db.delete(skinId);
		return { images: skin.preview_images, download_url: skin.download_url };
	}
});
