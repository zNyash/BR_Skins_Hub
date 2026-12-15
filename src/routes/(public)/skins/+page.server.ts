import { api } from "$convex/_generated/api";
import { convex } from "$lib/server/convex";
import { downloadCounts, withDownloads } from "$lib/server/counts";

export async function load({ depends }) {
	depends("app:skins");
	const [skins, downloads] = await Promise.all([
		convex.query(api.skins.listWithPlayers, {}),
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
