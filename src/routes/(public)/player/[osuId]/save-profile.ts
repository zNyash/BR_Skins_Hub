import { invalidate } from "$app/navigation";
import { request } from "$lib/api";

// For edits saved from the unsaved bar, which reloads once after every card has saved.
export async function sendProfile(body: Record<string, unknown>) {
	await request("/api/me/profile", { method: "PATCH", body });
}

export async function saveProfile(osuId: number, body: Record<string, unknown>) {
	await sendProfile(body);
	await invalidate(`app:player:${osuId}`);
}

export const errorMessage = (err: unknown, fallback: string) =>
	err instanceof Error ? err.message : fallback;
