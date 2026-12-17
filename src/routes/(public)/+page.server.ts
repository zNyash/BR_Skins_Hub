import { api } from "$convex/_generated/api";
import { BROWSER_CACHE_HEADERS, cachedQuery } from "$lib/server/cache";
import { convex } from "$lib/server/convex";
import { viewCounts, withViews } from "$lib/server/counts";

export async function load({ depends, locals, setHeaders }) {
	depends("app:players", "app:skins");
	if (!locals.user) setHeaders(BROWSER_CACHE_HEADERS);
	const [players, views, staffRoles] = await Promise.all([
		cachedQuery(api.players.listWithSkinCounts, {}),
		viewCounts(),
		convex.query(api.roles.staffRoles, {})
	]);
	const staff = new Map(staffRoles.map((r) => [r.osu_id, r.role]));
	return {
		players: players.map((p) => ({ ...withViews(p, views), staff: staff.get(p.osu_id) ?? null }))
	};
}
