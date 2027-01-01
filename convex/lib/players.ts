import type { QueryCtx } from "../_generated/server";
import { isLive } from "./live";

/** The signed-in account's player page, found by osu! id on every read, so a page made after the
 * login shows up without logging in again and a deleted one reads as gone. */
export async function ownPlayer(ctx: QueryCtx, osuId: number) {
	const player = await ctx.db
		.query("players")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osuId))
		.unique();
	return isLive(player) ? player : null;
}
