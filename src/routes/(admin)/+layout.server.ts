import { api } from "$convex/_generated/api";
import { can } from "$convex/lib/roles";
import { queryAsServer } from "$lib/server/convex";
import { assertDashboardPage } from "./dashboard/access";

// The pending-requests count lives here, apart from the dashboard's big lists, so approving or
// declining a request (`app:requests`) re-runs only this.
export async function load({ locals, depends }) {
	const user = assertDashboardPage(locals);
	// The root layout leaves the dashboard's lines out of the dictionary; staff get them all here.
	depends("app:locale");
	depends("app:requests");
	const pendingRequests = can(user.role, "requests.handle")
		? await queryAsServer(api.skinRequests.pendingCount, { actor_osu_id: user.osu_id })
		: 0;
	return { dict: locals.dict, pendingRequests };
}
