import { api } from "$convex/_generated/api";
import { convex } from "$lib/server/convex";
import { skinCounts } from "./skin-counts";

export async function load({ depends }) {
	depends("app:players", "app:skins");
	const [players, skins] = await Promise.all([
		convex.query(api.players.list, {}),
		convex.query(api.skins.listWithPlayers, {})
	]);
	const counts = skinCounts(skins);
	return {
		players: players.map((p) => ({ ...p, skin_count: counts.get(p.osu_id) ?? 0 }))
	};
}
