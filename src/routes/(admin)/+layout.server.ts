import { api } from "$convex/_generated/api";
import { can } from "$convex/lib/roles";
import { queryAsServer } from "$lib/server/convex";
import { assertDashboardPage } from "./dashboard/access";
import type { SectionId } from "./dashboard/sections";

// The waiting counts (skin requests, open reports) live here, apart from the dashboard's big
// lists, so handling one (`app:requests`, `app:reports`) re-runs only this.
export async function load({ locals, depends }) {
	const user = assertDashboardPage(locals);
	// The root layout leaves the dashboard's lines out of the dictionary; staff get them all here.
	depends("app:locale");
	depends("app:requests");
	depends("app:reports");
	const actor = { actor_osu_id: user.osu_id };
	const [requests, reports] = await Promise.all([
		can(user.role, "requests.handle") ? queryAsServer(api.skinRequests.pendingCount, actor) : 0,
		can(user.role, "reports.review") ? queryAsServer(api.reports.openCount, actor) : 0
	]);
	const pending: Partial<Record<SectionId, number>> = { requests, reports };
	return { dict: locals.dict, pending };
}
