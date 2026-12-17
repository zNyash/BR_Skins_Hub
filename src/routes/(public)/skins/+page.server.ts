import { api } from "$convex/_generated/api";
import { BROWSER_CACHE_HEADERS, cachedQuery } from "$lib/server/cache";
import { downloadCounts, withDownloads } from "$lib/server/counts";

export async function load({ depends, locals, setHeaders }) {
	depends("app:skins");
	if (!locals.user) setHeaders(BROWSER_CACHE_HEADERS);
	const [skins, downloads] = await Promise.all([
		cachedQuery(api.skins.listWithPlayers, {}),
		downloadCounts()
	]);
	// Cards only need who uses the skin, not whole player records.
	return {
		skins: skins.map(({ players, ...skin }) => ({
			...withDownloads(skin, downloads),
			players: players.map((p) => ({ osu_id: p.osu_id, name: p.name }))
		}))
	};
}
