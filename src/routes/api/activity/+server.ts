import { json } from "@sveltejs/kit";
import { parseActivityFilters } from "$lib/activity";
import { activityPage } from "$lib/server/activity";
import { requirePermission } from "$lib/server/auth";
import type { RequestHandler } from "./$types";

/** The next page of the activity log, for "Load more". */
export const GET: RequestHandler = async (event) => {
	const staff = requirePermission(event, "activity.view");
	const params = event.url.searchParams;
	return json(
		await activityPage(staff.osu_id, parseActivityFilters(params), params.get("cursor") || null)
	);
};
