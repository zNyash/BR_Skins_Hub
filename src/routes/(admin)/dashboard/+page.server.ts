import { api } from "$convex/_generated/api";
import { can } from "$convex/lib/roles";
import { queryAsServer } from "$lib/server/convex";

// Home's report queues: the open ones for whoever reviews them, and each staff member's own.
export async function load({ locals, depends }) {
	depends("app:reports");
	const user = locals.user!;
	const actor = { actor_osu_id: user.osu_id };
	const [open, mine] = await Promise.all([
		can(user.role, "reports.review") ? queryAsServer(api.reports.open, actor) : null,
		queryAsServer(api.reports.mine, actor)
	]);
	return { reports: { open, mine } };
}
