import type { QueryCtx } from "../_generated/server";
import { isLive } from "./live";
import { ownPlayer } from "./ownPlayer";

type BadgedPlayer = { badges?: { id: string }[]; deleted_at?: number } | null;

/** Whether the player is live and has been given the Translator badge. */
export function hasTranslatorBadge(player: BadgedPlayer): boolean {
	return player != null && isLive(player) && !!player.badges?.some((b) => b.id === "translator");
}

/** An account is a Translator through its player's badge; no player, no access. */
export async function isTranslator(ctx: QueryCtx, osuId: number): Promise<boolean> {
	return hasTranslatorBadge(await ownPlayer(ctx, osuId));
}
