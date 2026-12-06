import { api } from "$convex/_generated/api";
import { convex } from "$lib/server/convex";

export async function load({ depends }) {
	depends("app:skins");
	const skins = await convex.query(api.skins.listWithPlayers, {});
	// Cards only need who uses the skin, not whole player records.
	return {
		skins: skins.map(({ players, ...skin }) => ({
			...skin,
			players: players.map((p) => ({ osu_id: p.osu_id, name: p.name }))
		}))
	};
}
