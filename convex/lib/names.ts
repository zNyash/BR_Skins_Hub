import type { QueryCtx } from "../_generated/server";

/** An osu! username for staff to read, or the id when the person never logged in. */
export async function nameOf(ctx: QueryCtx, osu_id: number): Promise<string> {
	const user = await ctx.db
		.query("authUsers")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
		.unique();
	return user?.username ?? String(osu_id);
}
