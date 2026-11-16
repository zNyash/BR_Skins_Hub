import { error } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { convex } from "$lib/server/convex";
import { EDIT_MODE_COOKIE } from "./edit-mode";

export async function load({ params, depends, cookies }) {
	depends("app:player:" + params.osuId);

	const player = await convex.query(api.players.get, { osu_id: Number(params.osuId) });
	if (!player) error(404, "Player not found");

	return {
		player,
		page_hue: player.hue ?? null,
		edit_mode: cookies.get(EDIT_MODE_COOKIE) === "1"
	};
}
