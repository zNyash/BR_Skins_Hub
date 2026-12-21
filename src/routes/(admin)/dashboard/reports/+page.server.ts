import { api } from "$convex/_generated/api";
import { assertPermissionPage } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";

// Open reports (oldest first) and the last 100 handled ones (newest first).
export async function load({ locals, depends }) {
	assertPermissionPage(locals, "reports.review");
	depends("app:reports");
	const actor = { actor_osu_id: locals.user!.osu_id };
	const [open, handled] = await Promise.all([
		queryAsServer(api.reports.open, actor),
		queryAsServer(api.reports.handled, actor)
	]);
	return { open, handled };
}
