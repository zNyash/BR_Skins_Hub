import { invalidate } from "$app/navigation";
import { request } from "$lib/api";

export async function saveProfile(osuId: number, body: Record<string, unknown>) {
	await request("/api/me/profile", { method: "PATCH", body });
	await invalidate(`app:player:${osuId}`);
}

export const errorMessage = (err: unknown, fallback: string) =>
	err instanceof Error ? err.message : fallback;
