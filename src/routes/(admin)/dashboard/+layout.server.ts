import { can } from "$convex/lib/roles";
import { parseLayout, LAYOUT_COOKIE } from "./dashboard-layout";
import { assertDashboardPage } from "./access";

// The players, skins and devices come from +layout.ts, which keeps them in the browser.
export async function load({ locals, cookies }) {
	const user = assertDashboardPage(locals);
	return {
		staff: can(user.role, "dashboard.home"),
		viewer: user.osu_id,
		layout: parseLayout(cookies.get(LAYOUT_COOKIE))
	};
}
