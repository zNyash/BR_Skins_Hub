import { api } from "$convex/_generated/api";
import { cachedQuery } from "$lib/server/cache";
import { convex } from "$lib/server/convex";
import { downloadCounts, viewCounts, withDownloads, withViews } from "$lib/server/counts";

export type PublicPlayer = Awaited<ReturnType<typeof listPublicPlayers>>[number];
export type PublicSkin = Awaited<ReturnType<typeof listPublicSkins>>[number];

export async function listPublicPlayers() {
	const [players, views, staffRoles] = await Promise.all([
		cachedQuery(api.players.listWithSkinCounts, {}),
		viewCounts(),
		convex.query(api.roles.staffRoles, {})
	]);
	const staff = new Map(staffRoles.map((r) => [r.osu_id, r.role]));
	return players.map((p) => ({ ...withViews(p, views), staff: staff.get(p.osu_id) ?? null }));
}

export async function listPublicSkins() {
	const [skins, downloads] = await Promise.all([
		cachedQuery(api.skins.listWithPlayers, {}),
		downloadCounts()
	]);
	// Cards only need who uses the skin, not whole player records.
	return skins.map(({ players, ...skin }) => ({
		...withDownloads(skin, downloads),
		players: players.map((p) => ({ osu_id: p.osu_id, name: p.name }))
	}));
}
