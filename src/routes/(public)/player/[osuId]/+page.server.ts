import { error } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { convex, queryAsServer } from "$lib/server/convex";
import { FIVE_MINUTES, browserCache, cachedQuery } from "$lib/server/cache";
import { downloadCounts, withDownloads, withViews } from "$lib/server/counts";
import { tFor } from "$lib/i18n/server";
import { EDIT_MODE_COOKIE } from "./edit-mode";

export async function load({ params, depends, cookies, locals, setHeaders }) {
	depends("app:player:" + params.osuId, "app:requests");
	if (!locals.user) setHeaders(browserCache(FIVE_MINUTES));

	const osuId = Number(params.osuId);
	// The player on their own page gets it even while they've hidden it; everyone else doesn't.
	const found =
		locals.user?.osu_id === osuId
			? await queryAsServer(api.players.getOwn, { actor_osu_id: osuId })
			: await cachedQuery(api.players.get, { osu_id: osuId }, FIVE_MINUTES);
	if (!found) error(404, tFor(locals)("public.error.player_not_found"));
	// The player on their own page can add any of the site's skins, so they get the whole list,
	// and their pending skin requests. Visitors never get either.
	const isSelf = locals.user?.osu_id === found.osu_id;
	const [views, downloads, staffRoles, siteSkins, requests] = await Promise.all([
		cachedQuery(api.players.viewsFor, { id: found._id }),
		downloadCounts(),
		convex.query(api.roles.staffRoles, {}),
		isSelf ? convex.query(api.skins.list, {}) : null,
		isSelf ? queryAsServer(api.skinRequests.mine, { actor_osu_id: found.osu_id }) : []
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
		site_skins: siteSkins?.map((s) => withDownloads(s, downloads)) ?? null,
		requests,
		edit_mode: cookies.get(EDIT_MODE_COOKIE) === "1"
	};
}
