import { request } from "$lib/api";

// For edits saved from the unsaved bar, which reloads once after every card has saved.
export async function sendProfile(body: Record<string, unknown>) {
	await request("/api/me/profile", { method: "PATCH", body });
}

export const errorMessage = (err: unknown, fallback: string) =>
	err instanceof Error ? err.message : fallback;
