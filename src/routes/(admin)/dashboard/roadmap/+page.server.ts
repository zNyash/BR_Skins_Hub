import { api } from "$convex/_generated/api";
import { assertPermissionPage } from "$lib/server/auth";
import { lucideIconData } from "@brskins/ui/lucide-icon";
import { queryAsServer } from "$lib/server/convex";
import type { Card } from "$convex/lib/roadmap";

export async function load({ locals, depends }) {
	// Checked here too: a page's own load can run without the layout's.
	assertPermissionPage(locals, "roadmap.view");
	depends("app:roadmap");
	const cards = (await queryAsServer(api.roadmap.board, {
		actor_osu_id: locals.user!.osu_id
	})) as Card[];
	// The icons the cards use, so they're in the server-rendered page without the whole set.
	const used = [...new Set(cards.flatMap((c) => (c.icon ? [c.icon] : [])))];
	// If the set can't be read here, the browser loads the icons instead.
	const icons = await lucideIconData(used).catch(() => ({}));
	return { cards, icons };
}
