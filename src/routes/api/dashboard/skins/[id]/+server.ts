import { error, json } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { tRequest } from "$lib/i18n/server";
import { requirePermission } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";
import { downloadCounts, withDownloads } from "$lib/server/counts";
import { NO_STORE } from "$lib/server/no-store";
import type { RequestHandler } from "./$types";

/** One skin with the players who use it, for the editor. */
export const GET: RequestHandler = async (event) => {
	requirePermission(event, "dashboard.home");
	const [skin, downloads] = await Promise.all([
		queryAsServer(api.dashboard.skin, { id: event.params.id }),
		downloadCounts()
	]);
	if (!skin) error(404, tRequest()("errors.skin.not_found"));
	return json(withDownloads(skin, downloads), NO_STORE);
};
