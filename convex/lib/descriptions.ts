import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

function rowOf(ctx: QueryCtx, player_id: Id<"players">) {
	return ctx.db
		.query("playerDescriptions")
		.withIndex("by_player", (q) => q.eq("player_id", player_id))
		.unique();
}

/** The player's description; one not yet moved by migrations:moveDescriptions still counts. */
export async function descriptionOf(ctx: QueryCtx, player: Doc<"players">) {
	return (await rowOf(ctx, player._id))?.text ?? player.description;
}

/** Saves the description in its own table ("" removes it) and drops any old copy on the row. */
export async function setDescription(ctx: MutationCtx, player: Doc<"players">, text: string) {
	const row = await rowOf(ctx, player._id);
	if (text === "") {
		if (row) await ctx.db.delete(row._id);
	} else if (row) {
		if (row.text !== text) await ctx.db.patch(row._id, { text });
	} else {
		await ctx.db.insert("playerDescriptions", { player_id: player._id, text });
	}
	if (player.description !== undefined) await ctx.db.patch(player._id, { description: undefined });
}

/** For a delete for good. */
export async function deleteDescription(ctx: MutationCtx, player_id: Id<"players">) {
	const row = await rowOf(ctx, player_id);
	if (row) await ctx.db.delete(row._id);
}
