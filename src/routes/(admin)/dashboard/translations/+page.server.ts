import { api } from "$convex/_generated/api";
import { hasPermission } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";

export async function load({ locals, depends }) {
	depends("app:translations");
	// Without translations.edit the layout shows "no access"; nothing to load.
	if (!hasPermission(locals, "translations.edit")) return { rows: [], names: [] };
	return queryAsServer(api.translations.list, { actor_osu_id: locals.user!.osu_id });
}
