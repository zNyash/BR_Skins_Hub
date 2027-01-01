import { authUserOf } from "./authUsers";
import type { QueryCtx } from "../_generated/server";

/** An osu! username for staff to read, or the id when the person never logged in. */
export async function nameOf(ctx: QueryCtx, osu_id: number): Promise<string> {
	const user = await authUserOf(ctx, osu_id);
	return user?.username ?? String(osu_id);
}
