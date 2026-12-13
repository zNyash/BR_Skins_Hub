import { api } from "$convex/_generated/api";
import { hasPermission } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";

export async function load({ locals, depends }) {
	depends("app:deleted");
	// Without deleted.manage the layout shows "no access"; nothing to load.
	if (!hasPermission(locals, "deleted.manage")) {
		return { deleted: { players: [], skins: [], devices: [] } };
	}
	return { deleted: await queryAsServer(api.deleted.list, { actor_osu_id: locals.user!.osu_id }) };
}
