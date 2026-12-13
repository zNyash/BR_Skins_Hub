import { api } from "$convex/_generated/api";
import { hasPermission } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";

export async function load({ locals, depends }) {
	depends("app:team");
	// Without team.manage the layout shows "no access"; nothing to load.
	if (!hasPermission(locals, "team.manage")) return { team: [] };
	return { team: await queryAsServer(api.roles.team, { actor_osu_id: locals.user!.osu_id }) };
}
