import { v } from "convex/values";
import { internalMutation, query, type QueryCtx } from "./_generated/server";
import { fail, serverMutation, serverQuery, staffMutation } from "./lib/functions";
import { livePlayerIds, setSkinPlayers } from "./lib/relations";
import { skinFields } from "./validators";
import type { Doc, Id } from "./_generated/dataModel";
import { changedFields, logActivity } from "./lib/activity";
import { authorParts } from "./lib/authors";
import { isLive, isPublic, live } from "./lib/live";
import { addDownloads, downloadsOf } from "./lib/counters";
import { alignHashes } from "./lib/previews";
import { checkSourceCount, insertSkin } from "./lib/insertSkin";
import { sameValue } from "./lib/setup";
import { linksOf, mergeExtras, mergeSources, sourcesOf } from "./lib/sources";

function normalizeSkinId(ctx: QueryCtx, id: string): Id<"skins"> {
	return ctx.db.normalizeId("skins", id) ?? fail(404, "errors.skin.not_found");
}

/** The skin a write is about; a deleted one is gone for writes too. */
async function liveSkin(ctx: QueryCtx, id: string) {
	const skin = await ctx.db.get(normalizeSkinId(ctx, id));
	return isLive(skin) ? skin : fail(404, "errors.skin.not_found");
}

// Without players, so the public listing stays small.
export const list = query({
	args: {},
	handler: async (ctx) => live(await ctx.db.query("skins").collect())
});

/** Every skin's download link, deleted skins included: a file one of them links must stay. */
export const downloadLinks = serverQuery({
	args: {},
	handler: async (ctx) => (await ctx.db.query("skins").collect()).flatMap(linksOf)
});

/** Every live skin with its players; `keep` picks which players count. */
async function skinsWithPlayers(ctx: QueryCtx, keep: (p: Doc<"players">) => boolean) {
	const [skins, relations, players] = await Promise.all([
		ctx.db.query("skins").collect(),
		ctx.db.query("playerSkins").collect(),
		ctx.db.query("players").collect()
	]);

	const playersById = new Map(players.filter(keep).map((p) => [p._id, p]));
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

/** The public skins list: players who hid their page aren't shown as using a skin. */
export const listWithPlayers = query({
	args: {},
	handler: (ctx) => skinsWithPlayers(ctx, isPublic)
});

/** The dashboard's: hidden players included, so a skin save keeps their links. */
export const listWithPlayersForStaff = serverQuery({
	args: {},
	handler: (ctx) => skinsWithPlayers(ctx, isLive)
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
		// The author links come from skins.authorLinks: reading every player here would do it
		// again for each skin page, each time any player changes.
		return { ...skin, players: players.filter(isPublic) };
	}
});

/**
 * Every live skin's author text cut into names, each linked to the player it names (see
 * authorParts). One query for all skins, so a player edit re-reads the players once, not once per
 * skin page.
 */
export const authorLinks = query({
	args: {},
	handler: async (ctx) => {
		const [skins, players] = await Promise.all([
			ctx.db.query("skins").collect(),
			ctx.db.query("players").collect()
		]);
		const livePlayers = players.filter(isPublic);
		return live(skins).flatMap((s) =>
			s.author ? [{ id: s._id, parts: authorParts(s.author, livePlayers) }] : []
		);
	}
});

/** Every skin's download count (new counter rows only; add the legacy `download_count` on top).
 * Its own query so a download only re-runs this small one, not the lists. */
export const downloadCounts = query({
	args: {},
	handler: async (ctx) =>
		(await ctx.db.query("skinDownloads").collect()).map((r) => ({ id: r.skin_id, count: r.count }))
});

/** One skin's download count, like downloadCounts. */
export const downloadsFor = query({
	args: { id: v.id("skins") },
	handler: (ctx, { id }) => downloadsOf(ctx, id)
});

export const upsert = staffMutation("content.edit")({
	args: {
		id: v.optional(v.string()),
		...skinFields,
		player_ids: v.optional(v.array(v.id("players")))
	},
	handler: async (ctx, { id, player_ids, ...rest }) => {
		if (player_ids) {
			const players = await Promise.all(player_ids.map((p) => ctx.db.get(p)));
			if (!players.every(isLive)) fail(404, "errors.player.not_found");
		}
		if (id === undefined) {
			const skinId = await insertSkin(ctx.db, rest);
			if (player_ids) await setSkinPlayers(ctx.db, skinId, player_ids);
			await logActivity(ctx, ctx.actorOsuId, {
				area: "skins",
				action: "added",
				...skinTarget(skinId, rest.name)
			});
			return skinId;
		}

		const current = await liveSkin(ctx, id);
		const skinId = current._id;
		checkSourceCount(rest.sources);
		const next = {
			...rest,
			// Hashes the editor sent first, then the stored ones for images that stayed.
			preview_hashes: alignHashes(rest.preview_images, rest, current),
			// A new link is a new file: its size is looked up again on the next visit.
			sources: mergeSources(rest.sources, sourcesOf(current)),
			// Left out of the save = no extras.
			extras: mergeExtras(rest.extras, current.extras)
		};
		const fields = await changedSkinFields(ctx, current, next, player_ids);
		// A save that changes nothing leaves the "updated" date alone.
		if (fields.length === 0 && sameValue(next.preview_hashes, current.preview_hashes))
			return skinId;

		await ctx.db.patch(skinId, {
			...next,
			download_url: undefined,
			download_size: undefined,
			...(fields.length > 0 && { updated_at: Date.now() })
		});
		if (player_ids) await setSkinPlayers(ctx.db, skinId, player_ids);
		if (fields.length > 0) {
			await logActivity(ctx, ctx.actorOsuId, {
				area: "skins",
				action: "edited",
				...skinTarget(skinId, rest.name),
				fields
			});
		}
		return skinId;
	}
});

const skinTarget = (id: Id<"skins">, name: string) => ({
	target_type: "skin" as const,
	target_id: id as string,
	target_name: name
});

type SkinSave = Pick<Doc<"skins">, "name" | "author" | "extras" | "preview_images" | "tags"> & {
	sources: NonNullable<Doc<"skins">["sources"]>;
};

/** What a save changes, compared by what staff see: links without their looked-up sizes, and the
 * players whatever their order. */
async function changedSkinFields(
	ctx: QueryCtx,
	current: Doc<"skins">,
	next: SkinSave,
	playerIds: Id<"players">[] | undefined
): Promise<string[]> {
	const shown = (skin: SkinSave) => ({
		name: skin.name,
		author: skin.author,
		sources: skin.sources.map((s) => s.url),
		extras: skin.extras?.url ?? null,
		preview_images: skin.preview_images,
		tags: skin.tags
	});
	const fields = changedFields(shown({ ...current, sources: sourcesOf(current) }), shown(next));
	if (!playerIds) return fields;
	const before = await livePlayerIds(ctx.db, current._id);
	const samePlayers = sameValue([...before].sort(), [...new Set(playerIds)].sort());
	return samePlayers ? fields : [...fields, "players"];
}

/** Saves the sizes the skin page looked up, for the links the skin still has. */
export const setSourceSizes = serverMutation({
	args: { id: v.id("skins"), sizes: v.array(v.object({ url: v.string(), size: v.number() })) },
	handler: async (ctx, { id, sizes }) => {
		const skin = await ctx.db.get(id);
		if (!isLive(skin)) return;
		const found = new Map(sizes.map((s) => [s.url, s.size]));
		const sources = sourcesOf(skin).map((s) => {
			const size = found.get(s.url);
			return size === undefined ? s : { ...s, size };
		});
		const extrasSize = skin.extras && found.get(skin.extras.url);
		const extras = extrasSize ? { ...skin.extras!, size: extrasSize } : skin.extras;
		await ctx.db.patch(id, {
			sources,
			extras,
			download_url: undefined,
			download_size: undefined
		});
	}
});

export const incrementDownloads = serverMutation({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const skin = await liveSkin(ctx, id);
		await addDownloads(ctx, skin._id);
	}
});

export const remove = staffMutation("content.delete")({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const skin = await liveSkin(ctx, id);
		// Soft: the files and player links stay, so the Owner can restore it (convex/deleted.ts).
		await ctx.db.patch(skin._id, { deleted_at: Date.now(), deleted_by: ctx.actorOsuId });
		await logActivity(ctx, ctx.actorOsuId, {
			area: "skins",
			action: "deleted",
			...skinTarget(skin._id, skin.name)
		});
	}
});

/**
 * Saves image hashes made outside the editor (scripts/backfill-preview-hashes.ts), through the
 * Convex CLI only. A hash only lands on an image the skin still has, so a skin edited meanwhile
 * keeps its own. Not a content change: updated_at stays.
 */
export const setPreviewHashes = internalMutation({
	args: {
		skins: v.array(
			v.object({
				id: v.id("skins"),
				preview_images: v.array(v.string()),
				preview_hashes: v.array(v.string())
			})
		)
	},
	handler: async (ctx, { skins }) => {
		let updated = 0;
		for (const incoming of skins) {
			const current = await ctx.db.get(incoming.id);
			if (!current) continue;
			const preview_hashes = alignHashes(current.preview_images, current, incoming);
			if (JSON.stringify(preview_hashes) === JSON.stringify(current.preview_hashes)) continue;
			await ctx.db.patch(incoming.id, { preview_hashes });
			updated++;
		}
		return { updated };
	}
});
