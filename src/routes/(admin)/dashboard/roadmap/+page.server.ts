import { api } from "$convex/_generated/api";
import { assertAdminPage } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";
import type { Card } from "$convex/lib/roadmap";

export async function load({ locals, depends }) {
	// Checked here too: a page's own load can run without the layout's.
	assertAdminPage(locals);
	depends("app:roadmap");
	return { cards: (await queryAsServer(api.roadmap.board, {})) as Card[] };
}
