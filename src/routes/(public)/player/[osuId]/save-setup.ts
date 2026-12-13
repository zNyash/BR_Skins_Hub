import { invalidate } from "$app/navigation";
import type { SetupPatch } from "$convex/lib/setup";
import { request } from "$lib/api";

export async function saveSetup(playerId: string, osuId: number, body: SetupPatch) {
	await request(`/api/players/${playerId}/setup`, { method: "PATCH", body });
	await invalidate(`app:player:${osuId}`);
}

// The in-place editors: the page's unsaved guard reloads once after every editor has sent.
export async function sendSetup(playerId: string, body: SetupPatch) {
	await request(`/api/players/${playerId}/setup`, { method: "PATCH", body });
}
