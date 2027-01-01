import { v } from "convex/values";
import type { QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { descriptionOf } from "./lib/descriptions";
import { serverQuery } from "./lib/functions";
import { isLive, live } from "./lib/live";
import { sortPlayerSkins } from "./lib/order";

// What the dashboard reads: slim lists for every page, and one whole player or skin for its editor.
// Players who hid their page are included everywhere, marked by disabled_at.

/** What the dashboard shows of a skin's player. */
export type SkinPlayer = Pick<Doc<"players">, "_id" | "name" | "previous_usernames"> & {
	position: Doc<"playerSkins">["position"];
	hidden: boolean;
};

function skinPlayer(player: Doc<"players">, link: Doc<"playerSkins">): SkinPlayer {
	return {
		_id: player._id,
		name: player.name,
		previous_usernames: player.previous_usernames,
		position: link.position,
		hidden: link.hidden ?? false
	};
}

/** Every live player and skin. The About texts are long and no list shows them, so they stay out. */
export const lists = serverQuery({
	args: {},
	handler: async (ctx) => {
		const [allPlayers, allSkins, links] = await Promise.all([
			ctx.db.query("players").collect(),
			ctx.db.query("skins").collect(),
			ctx.db.query("playerSkins").collect()
		]);
		const players = live(allPlayers);
		const playersById = new Map(players.map((p) => [p._id, p]));
		const playersBySkin = new Map<Id<"skins">, SkinPlayer[]>();
		for (const link of links) {
			const player = playersById.get(link.player_id);
			if (!player) continue;
			const users = playersBySkin.get(link.skin_id) ?? [];
			users.push(skinPlayer(player, link));
			playersBySkin.set(link.skin_id, users);
		}
		return {
			players: players.map(withoutDescription),
			skins: live(allSkins).map((s) => ({ ...s, players: playersBySkin.get(s._id) ?? [] }))
		};
	}
});

function withoutDescription(player: Doc<"players">): Omit<Doc<"players">, "description"> {
	const slim = { ...player };
	delete slim.description;
	return slim;
}

/** One player for the editor: the About text, and their live skins in the page's order. */
export const player = serverQuery({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const playerId = ctx.db.normalizeId("players", id);
		const found = playerId && (await ctx.db.get(playerId));
		if (!isLive(found)) return null;
		const [description, skins] = await Promise.all([
			descriptionOf(ctx, found),
			skinsOf(ctx, found._id)
		]);
		return { player: { ...found, description }, skins };
	}
});

async function skinsOf(ctx: QueryCtx, playerId: Id<"players">) {
	const links = await ctx.db
		.query("playerSkins")
		.withIndex("by_player", (q) => q.eq("player_id", playerId))
		.collect();
	const entries = await Promise.all(
		links.map(async (link) => ({
			skin: await ctx.db.get(link.skin_id),
			position: link.position,
			hidden: link.hidden ?? false
		}))
	);
	return sortPlayerSkins(
		entries.flatMap(({ skin, ...link }) => (isLive(skin) ? [{ skin, ...link }] : []))
	);
}

/** One skin for the editor, with the players who use it. */
export const skin = serverQuery({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const skinId = ctx.db.normalizeId("skins", id);
		const found = skinId && (await ctx.db.get(skinId));
		if (!isLive(found)) return null;
		const links = await ctx.db
			.query("playerSkins")
			.withIndex("by_skin", (q) => q.eq("skin_id", found._id))
			.collect();
		const users = await Promise.all(
			links.map(async (link) => ({ link, player: await ctx.db.get(link.player_id) }))
		);
		return {
			...found,
			players: users.flatMap(({ link, player }) =>
				isLive(player) ? [skinPlayer(player, link)] : []
			)
		};
	}
});
