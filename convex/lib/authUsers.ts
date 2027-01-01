import type { QueryCtx } from "../_generated/server";

/** The account that signed in with this osu! id, if it ever did. */
export function authUserOf(ctx: QueryCtx, osuId: number) {
	return ctx.db
		.query("authUsers")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osuId))
		.unique();
}
