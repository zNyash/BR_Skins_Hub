import { api } from "$convex/_generated/api";
import { assertAdminPage } from "$lib/server/auth";
import { convex, queryAsServer } from "$lib/server/convex";
import { parseLayout, LAYOUT_COOKIE } from "./dashboard-layout";

export async function load({ locals, cookies, depends }) {
	assertAdminPage(locals);
	depends("app:skins");
	depends("app:players");
	depends("app:devices");
	depends("app:ignored-models");
	const [players, skins, devices, deviceSync, ignoredModels] = await Promise.all([
		convex.query(api.players.list, {}),
		convex.query(api.skins.listWithPlayers, {}),
		convex.query(api.devices.list, {}),
		convex.query(api.devices.lastSync, {}),
		queryAsServer(api.setupLinks.ignoredModels, {})
	]);
	return {
		players,
		skins,
		devices,
		device_sync: deviceSync,
		ignored_models: ignoredModels,
		layout: parseLayout(cookies.get(LAYOUT_COOKIE))
	};
}
