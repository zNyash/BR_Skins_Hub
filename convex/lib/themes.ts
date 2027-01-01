import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

export function themeRow(ctx: QueryCtx, playerId: Id<"players">) {
	return ctx.db
		.query("playerThemes")
		.withIndex("by_player", (q) => q.eq("player_id", playerId))
		.unique();
}
