import { api } from "$convex/_generated/api";
import { assertPermissionPage } from "$lib/server/auth";
import { convex, queryAsServer } from "$lib/server/convex";
import { parseLayout, LAYOUT_COOKIE } from "./dashboard-layout";

export async function load({ locals, cookies, depends }) {
	assertPermissionPage(locals, "dashboard.home");
	depends("app:skins");
	depends("app:players");
	depends("app:ignored-models");
	// Devices come from +layout.ts, so a device save doesn't reload all of this.
	const [players, skins, ignoredModels] = await Promise.all([
		convex.query(api.players.list, {}),
		convex.query(api.skins.listWithPlayers, {}),
		queryAsServer(api.setupLinks.ignoredModels, {})
	]);
	return {
		players,
		skins,
		ignored_models: ignoredModels,
		layout: parseLayout(cookies.get(LAYOUT_COOKIE))
	};
}
