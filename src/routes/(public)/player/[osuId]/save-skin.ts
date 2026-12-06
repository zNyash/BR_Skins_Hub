import type { Mod } from "$convex/lib/playerSkins";
import { request } from "$lib/api";

/**
 * Saves a player's main/hidden/mods on one of their skins. The caller reloads the player once its
 * saves are done (see skin-options.svelte), so a reload never lands between two saves.
 */
export async function saveSkin(
	playerId: string,
	osuId: number,
	skinId: string,
	body: { main?: boolean; hidden?: boolean; mods?: Mod[] }
) {
	await request(`/api/players/${playerId}/skins/${skinId}`, { method: "PATCH", body });
}
