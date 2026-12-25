import { redirect } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { can } from "$convex/lib/roles";
import { hasPermission } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";
import { lucideIconData } from "@brskins/ui/lucide-icon";
import { progress, type Card } from "$convex/lib/roadmap";
import { homeRoadmap } from "./home-roadmap";

// The Owner's Sign-ups switches and the roadmap's Now and Next for those who can see the roadmap.
// The waiting counts (requests, reports) come from the admin layout, shared with the sidebar.
export async function load({ locals, depends }) {
	// A Translator with no role has no Home: their dashboard is the Translations page.
	if (!hasPermission(locals, "dashboard.home")) redirect(302, "/dashboard/translations");
	depends("app:signups");
	depends("app:roadmap");
	const user = locals.user!;
	const actor = { actor_osu_id: user.osu_id };
	const [signups, roadmap] = await Promise.all([
		can(user.role, "signups.manage") ? queryAsServer(api.siteSettings.signups, actor) : null,
		can(user.role, "roadmap.view") ? loadRoadmap(actor) : null
	]);
	return { signups, roadmap };
}

async function loadRoadmap(actor: { actor_osu_id: number }) {
	const cards = (await queryAsServer(api.roadmap.board, actor)) as Card[];
	const { now, next } = homeRoadmap(cards);
	const shown = [...now, ...next];
	const used = [...new Set(shown.flatMap((c) => (c.icon ? [c.icon] : [])))];
	return {
		now,
		next,
		progress: Object.fromEntries(shown.map((c) => [c._id, progress(cards, c._id)])),
		// If the set can't be read here, the browser loads the icons instead.
		icons: await lucideIconData(used).catch(() => ({}))
	};
}
