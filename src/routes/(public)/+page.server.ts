import { api } from "$convex/_generated/api";
import { convex } from "$lib/server/convex";
import { skinCounts } from "./skin-counts";

export async function load({ depends }) {
	depends("app:players", "app:skins");
	const [players, skins, staffRoles] = await Promise.all([
		convex.query(api.players.list, {}),
		convex.query(api.skins.listWithPlayers, {}),
		convex.query(api.roles.staffRoles, {})
	]);
	const staff = new Map(staffRoles.map((r) => [r.osu_id, r.role]));
	const counts = skinCounts(skins);
	return {
		players: players.map((p) => ({
			...p,
			skin_count: counts.get(p.osu_id) ?? 0,
			staff: staff.get(p.osu_id) ?? null
		}))
	};
}
