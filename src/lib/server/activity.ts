import { api } from "$convex/_generated/api";
import type { ActivityFilters } from "$lib/activity";
import { queryAsServer } from "./convex";

const PAGE_SIZE = 50;

/** One page of the activity log, as this staff member may see it. */
export function activityPage(
	actorOsuId: number,
	{ person, area }: ActivityFilters,
	cursor: string | null
) {
	return queryAsServer(api.activity.list, {
		actor_osu_id: actorOsuId,
		actor: person,
		area,
		paginationOpts: { numItems: PAGE_SIZE, cursor }
	});
}
