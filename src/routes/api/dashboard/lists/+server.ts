import { json } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";
import { downloadCounts, viewCounts, withDownloads, withViews } from "$lib/server/counts";
import { NO_STORE } from "$lib/server/no-store";
import type { DashboardLists } from "$lib/types";
import type { RequestHandler } from "./$types";

/** Every player and skin, as the dashboard's lists show them. */
export const GET: RequestHandler = async (event) => {
	requirePermission(event, "dashboard.home");
	const [{ players, skins }, ignored_models, views, downloads] = await Promise.all([
		queryAsServer(api.dashboard.lists, {}),
		queryAsServer(api.setupLinks.ignoredModels, {}),
		viewCounts(),
		downloadCounts()
	]);
	const lists: DashboardLists = {
		players: players.map((p) => withViews(p, views)),
		skins: skins.map((s) => withDownloads(s, downloads)),
		ignored_models
	};
	return json(lists, NO_STORE);
};
