import { error } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { convex } from "$lib/server/convex";
import { tFor } from "$lib/i18n/server";
import { EDIT_MODE_COOKIE } from "./edit-mode";

export async function load({ params, depends, cookies, locals }) {
	depends("app:player:" + params.osuId);

	const player = await convex.query(api.players.get, { osu_id: Number(params.osuId) });
	if (!player) error(404, tFor(locals)("public.error.player_not_found"));

	return {
		player,
		// The staff badge comes from the person's role, never from the player's data.
		staff:
			(await convex.query(api.roles.staffRoles, {})).find((r) => r.osu_id === player.osu_id)
				?.role ?? null,
		page_hue: player.hue ?? null,
		edit_mode: cookies.get(EDIT_MODE_COOKIE) === "1"
	};
}
