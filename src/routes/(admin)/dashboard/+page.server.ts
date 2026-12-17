import { redirect } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { can } from "$convex/lib/roles";
import { hasPermission } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";

// Home's report queues (the open ones for whoever reviews them, and each staff member's own) and
// the number of skin requests waiting, and the Owner's Sign-ups switches.
export async function load({ locals, depends }) {
	// A Translator with no role has no Home: their dashboard is the Translations page.
	if (!hasPermission(locals, "dashboard.home")) redirect(302, "/dashboard/translations");
	depends("app:reports");
	depends("app:requests");
	depends("app:signups");
	const user = locals.user!;
	const actor = { actor_osu_id: user.osu_id };
	const [open, mine, requests, signups] = await Promise.all([
		can(user.role, "reports.review") ? queryAsServer(api.reports.open, actor) : null,
		queryAsServer(api.reports.mine, actor),
		can(user.role, "requests.handle") ? queryAsServer(api.skinRequests.pending, actor) : [],
		can(user.role, "signups.manage") ? queryAsServer(api.siteSettings.signups, actor) : null
	]);
	return { reports: { open, mine }, pendingRequests: requests.length, signups };
}
