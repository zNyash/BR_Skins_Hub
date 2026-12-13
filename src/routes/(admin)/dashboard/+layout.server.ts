import { redirect } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { can } from "$convex/lib/roles";
import { convex, queryAsServer } from "$lib/server/convex";
import { parseLayout, LAYOUT_COOKIE } from "./dashboard-layout";
import { visibleSections } from "./sections";

export async function load({ locals, cookies, depends }) {
	const user = locals.user;
	if (!user) redirect(302, "/auth/login");
	if (visibleSections(user.role, user.translator).length === 0) redirect(302, "/");
	depends("app:skins");
	depends("app:players");
	depends("app:ignored-models");
	const layout = parseLayout(cookies.get(LAYOUT_COOKIE));
	// A Translator with no role only uses Translations: no staff data for them.
	const staff = can(user.role, "dashboard.home");
	if (!staff) return { staff, players: [], skins: [], ignored_models: [], layout };
	// Devices come from +layout.ts, so a device save doesn't reload all of this.
	const [players, skins, ignoredModels] = await Promise.all([
		convex.query(api.players.list, {}),
		convex.query(api.skins.listWithPlayers, {}),
		queryAsServer(api.setupLinks.ignoredModels, {})
	]);
	return { staff, players, skins, ignored_models: ignoredModels, layout };
}
