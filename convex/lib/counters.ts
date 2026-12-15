import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/** Adds `by` to a player's view count, making its row on the first view. */
export async function addViews(ctx: MutationCtx, player_id: Id<"players">, by = 1) {
	const row = await ctx.db
		.query("playerViews")
		.withIndex("by_player", (q) => q.eq("player_id", player_id))
		.unique();
	if (row) await ctx.db.patch(row._id, { count: row.count + by });
	else await ctx.db.insert("playerViews", { player_id, count: by });
}

/** Adds `by` to a skin's download count, making its row on the first download. */
export async function addDownloads(ctx: MutationCtx, skin_id: Id<"skins">, by = 1) {
	const row = await ctx.db
		.query("skinDownloads")
		.withIndex("by_skin", (q) => q.eq("skin_id", skin_id))
		.unique();
	if (row) await ctx.db.patch(row._id, { count: row.count + by });
	else await ctx.db.insert("skinDownloads", { skin_id, count: by });
}

export async function viewsOf(ctx: QueryCtx, player_id: Id<"players">) {
	const row = await ctx.db
		.query("playerViews")
		.withIndex("by_player", (q) => q.eq("player_id", player_id))
		.unique();
	return row?.count ?? 0;
}

export async function downloadsOf(ctx: QueryCtx, skin_id: Id<"skins">) {
	const row = await ctx.db
		.query("skinDownloads")
		.withIndex("by_skin", (q) => q.eq("skin_id", skin_id))
		.unique();
	return row?.count ?? 0;
}

/** Drops a player's or skin's counter row, for a delete for good. */
export async function deleteCounter(
	ctx: MutationCtx,
	of: { player: Id<"players"> } | { skin: Id<"skins"> }
) {
	const row =
		"player" in of
			? await ctx.db
					.query("playerViews")
					.withIndex("by_player", (q) => q.eq("player_id", of.player))
					.unique()
			: await ctx.db
					.query("skinDownloads")
					.withIndex("by_skin", (q) => q.eq("skin_id", of.skin))
					.unique();
	if (row) await ctx.db.delete(row._id);
}
