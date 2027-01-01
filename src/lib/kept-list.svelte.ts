import { error } from "@sveltejs/kit";
import { browser } from "$app/environment";
import type { PublicPlayer, PublicSkin } from "$lib/server/public-lists";

/**
 * A list page's data, kept in the browser after the first visit. Coming back shows it right away,
 * and a fresh one is fetched quietly and takes its place.
 */
export function keepList<T>(url: string) {
	let kept = $state.raw<T[]>();
	let keptText = "";

	async function fetchList(fetch: typeof globalThis.fetch): Promise<T[]> {
		const response = await fetch(url);
		if (!response.ok) error(response.status, await response.json());
		const text = await response.text();
		// The server is shared by every visitor, so nothing is kept there.
		if (!browser) return JSON.parse(text);
		// The same list again keeps the same objects, so nothing is drawn again.
		if (!kept || text !== keptText) {
			kept = JSON.parse(text) as T[];
			keptText = text;
		}
		return kept;
	}

	return {
		/** For the page's load(). */
		async load(fetch: typeof globalThis.fetch): Promise<T[]> {
			if (!kept) return fetchList(fetch);
			// If it fails, the kept list stays and the next visit tries again.
			fetchList(fetch).catch(() => {});
			return kept;
		},
		/** For the page: what load() gave, until something newer arrives. */
		latest: (loaded: T[]) => kept ?? loaded
	};
}

export const publicPlayers = keepList<PublicPlayer>("/api/players");
export const publicSkins = keepList<PublicSkin>("/api/skins");
