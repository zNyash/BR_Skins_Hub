import { error, json } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { tRequest } from "$lib/i18n/server";
import { requirePermission } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";
import { NO_STORE } from "$lib/server/no-store";
import type { RequestHandler } from "./$types";

/** One player with their About text and skins, for the editor. */
export const GET: RequestHandler = async (event) => {
	requirePermission(event, "dashboard.home");
	const player = await queryAsServer(api.dashboard.player, { id: event.params.id });
	if (!player) error(404, tRequest()("errors.player.not_found"));
	return json(player, NO_STORE);
};
