import { error } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { isAdmin, requireUser } from "$lib/server/auth";
import { mutateAsServer, queryAsServer } from "$lib/server/convex";
import { playerSkinPatch } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

/** Main/hidden/mods on one of a player's skins, by the player themself or an admin. Convex checks again. */
export const PATCH: RequestHandler = async (event) => {
	const user = requireUser(event);
	if (!isAdmin(user.osu_id)) {
		const authUser = await queryAsServer(api.auth.getUser, { osu_id: user.osu_id });
		if (authUser?.player_id !== event.params.id) error(403, "You can only edit your own skins");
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
