import { api } from "$convex/_generated/api";
import { hasPermission } from "$lib/server/auth";
import { lucideIconData } from "@brskins/ui/lucide-icon";
import { queryAsServer } from "$lib/server/convex";
import type { Card } from "$convex/lib/roadmap";
import { assertDashboardPage } from "../access";

export async function load({ locals, depends }) {
	// Checked here too: a page's own load can run without the layout's.
	assertDashboardPage(locals);
	depends("app:roadmap");
	// Without roadmap.view the layout shows "no access"; nothing to load.
	const canEdit = hasPermission(locals, "roadmap.edit");
	if (!hasPermission(locals, "roadmap.view")) return { cards: [] as Card[], icons: {}, canEdit };
	const cards = (await queryAsServer(api.roadmap.board, {
		actor_osu_id: locals.user!.osu_id
	})) as Card[];
	// The icons the cards use, so they're in the server-rendered page without the whole set.
	const used = [...new Set(cards.flatMap((c) => (c.icon ? [c.icon] : [])))];
	// If the set can't be read here, the browser loads the icons instead.
	const icons = await lucideIconData(used).catch(() => ({}));
	return { cards, icons, canEdit };
}
