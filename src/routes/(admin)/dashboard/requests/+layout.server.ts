import { api } from "$convex/_generated/api";
import { assertPermissionPage } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";

// The pending skin requests, oldest first, for both the list and the review screen.
export async function load({ locals, depends }) {
	assertPermissionPage(locals, "requests.handle");
	depends("app:requests");
	return {
		requests: await queryAsServer(api.skinRequests.pending, { actor_osu_id: locals.user!.osu_id })
	};
}
