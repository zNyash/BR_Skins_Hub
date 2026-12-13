import { can } from "$convex/lib/roles";
import { error } from "@sveltejs/kit";
import { tRequest } from "$lib/i18n/server";
import { api } from "$convex/_generated/api";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer, queryAsServer } from "$lib/server/convex";
import { playerSkinPatch } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

/** Main/hidden/mods on one of a player's skins, by the player themself or an admin. Convex checks again. */
export const PATCH: RequestHandler = async (event) => {
	const user = requireUser(event);
	if (!can(user.role, "content.edit")) {
		const authUser = await queryAsServer(api.auth.getUser, { osu_id: user.osu_id });
		if (authUser?.player_id !== event.params.id) error(403, tRequest()("errors.access.own_skins"));
	}
	const body = await parseBody(event.request, playerSkinPatch);

	// The route's and session's ids go last so nothing in the body could ever override them.
	await mutateAsServer(api.players.updateSkin, {
		...body,
		id: event.params.id,
		skin_id: event.params.skinId,
		actor_osu_id: user.osu_id
	});
	return new Response(null, { status: 204 });
};
