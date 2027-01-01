import { toast } from "svelte-sonner";
import { request } from "$lib/api";

/** Ends this session and goes home. If that fails, says why and stays, still logged in. */
export async function logout(): Promise<void> {
	try {
		await request("/auth/logout", { method: "POST" });
		window.location.href = "/";
	} catch (e) {
		toast.error((e as Error).message);
	}
}
