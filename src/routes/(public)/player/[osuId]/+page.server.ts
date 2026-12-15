import { error } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { convex } from "$lib/server/convex";
import { downloadCounts, withDownloads, withViews } from "$lib/server/counts";
import { tFor } from "$lib/i18n/server";
import { EDIT_MODE_COOKIE } from "./edit-mode";

export async function load({ params, depends, cookies, locals }) {
	depends("app:player:" + params.osuId);

	const found = await convex.query(api.players.get, { osu_id: Number(params.osuId) });
	if (!found) error(404, tFor(locals)("public.error.player_not_found"));
	const [views, downloads, staffRoles] = await Promise.all([
		convex.query(api.players.viewsFor, { id: found._id }),
		downloadCounts(),
		convex.query(api.roles.staffRoles, {})
	]);
	const player = {
		...withViews(found, views),
		skins: found.skins.map((s) => withDownloads(s, downloads))
	};

	return {
		player,
		// The staff badge comes from the person's role, never from the player's data.
		staff: staffRoles.find((r) => r.osu_id === player.osu_id)?.role ?? null,
		page_hue: player.hue ?? null,
		edit_mode: cookies.get(EDIT_MODE_COOKIE) === "1"
	};
}
