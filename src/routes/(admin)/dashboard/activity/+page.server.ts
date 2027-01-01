import { api } from "$convex/_generated/api";
import { parseActivityFilters } from "$lib/activity";
import { activityPage } from "$lib/server/activity";
import { assertPermissionPage } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";

export async function load({ locals, url }) {
	assertPermissionPage(locals, "activity.view");
	const actor_osu_id = locals.user!.osu_id;
	const filters = parseActivityFilters(url.searchParams);
	const [first, people] = await Promise.all([
		activityPage(actor_osu_id, filters, null),
		queryAsServer(api.activity.people, { actor_osu_id })
	]);
	return { filters, first, people };
}
