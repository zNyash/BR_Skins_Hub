import { resolve } from "$app/paths";

/** A player's profile page. */
export function playerPath(osuId: number) {
	return resolve("/(public)/player/[osuId]", { osuId: String(osuId) });
}
