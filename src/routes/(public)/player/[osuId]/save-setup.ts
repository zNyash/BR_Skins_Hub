import type { SetupPatch } from "$convex/lib/setup";
import { request } from "$lib/api";

// The in-place Setup editors: the page's unsaved guard reloads once after every editor has sent.
export async function sendSetup(playerId: string, body: SetupPatch) {
	await request(`/api/players/${playerId}/setup`, { method: "PATCH", body });
}
