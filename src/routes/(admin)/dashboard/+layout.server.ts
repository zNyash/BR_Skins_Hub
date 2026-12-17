import { api } from "$convex/_generated/api";
import { can } from "$convex/lib/roles";
import { queryAsServer } from "$lib/server/convex";
import { downloadCounts, viewCounts, withDownloads, withViews } from "$lib/server/counts";
import { parseLayout, LAYOUT_COOKIE } from "./dashboard-layout";
import { assertDashboardPage } from "./access";

export async function load({ locals, cookies, depends }) {
	const user = assertDashboardPage(locals);
	depends("app:skins");
	depends("app:players");
	depends("app:ignored-models");
	depends("app:requests");
	const layout = parseLayout(cookies.get(LAYOUT_COOKIE));
	// A Translator with no role only uses Translations: no staff data for them.
	const staff = can(user.role, "dashboard.home");
	if (!staff)
		return { staff, players: [], skins: [], ignored_models: [], pendingRequests: 0, layout };
	// Devices come from +layout.ts, so a device save doesn't reload all of this.
	const [players, skins, ignoredModels, views, downloads, pendingRequests] = await Promise.all([
		queryAsServer(api.players.listForStaff, {}),
		queryAsServer(api.skins.listWithPlayersForStaff, {}),
		queryAsServer(api.setupLinks.ignoredModels, {}),
		viewCounts(),
		downloadCounts(),
		can(user.role, "requests.handle")
			? queryAsServer(api.skinRequests.pendingCount, { actor_osu_id: user.osu_id })
			: 0
	]);
	return {
		staff,
		players: players.map((p) => withViews(p, views)),
		skins: skins.map((s) => withDownloads(s, downloads)),
		ignored_models: ignoredModels,
		pendingRequests,
		layout
	};
}
