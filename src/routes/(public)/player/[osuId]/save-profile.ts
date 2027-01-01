import { request } from "$lib/api";

// For edits saved from the unsaved bar, which reloads once after every card has saved.
export async function saveProfile(body: Record<string, unknown>) {
	await request("/api/me/profile", { method: "PATCH", body });
}
