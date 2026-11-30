import { invalidate } from "$app/navigation";
import type { SetupPatch } from "$convex/lib/setup";
import { request } from "$lib/api";

export async function saveSetup(playerId: string, osuId: number, body: SetupPatch) {
	await request(`/api/players/${playerId}/setup`, { method: "PATCH", body });
	await invalidate(`app:player:${osuId}`);
}
