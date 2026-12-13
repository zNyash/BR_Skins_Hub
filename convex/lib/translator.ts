import type { QueryCtx } from "../_generated/server";
import { isLive } from "./live";

type BadgedPlayer = { badges?: { id: string }[]; deleted_at?: number } | null;

/** Whether the player is live and has been given the Translator badge. */
export function hasTranslatorBadge(player: BadgedPlayer): boolean {
	return player != null && isLive(player) && !!player.badges?.some((b) => b.id === "translator");
}

/** An account is a Translator through its linked player's badge; no linked player, no access. */
export async function isTranslator(ctx: QueryCtx, osuId: number): Promise<boolean> {
	const user = await ctx.db
		.query("authUsers")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osuId))
		.unique();
	if (!user?.player_id) return false;
	return hasTranslatorBadge(await ctx.db.get(user.player_id));
}
