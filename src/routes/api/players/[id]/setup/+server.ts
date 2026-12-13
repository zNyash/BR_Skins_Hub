import { can } from "$convex/lib/roles";
import { error } from "@sveltejs/kit";
import { tRequest } from "$lib/i18n/server";
import { api } from "$convex/_generated/api";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer, queryAsServer } from "$lib/server/convex";
import { setupPatch } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

export const PATCH: RequestHandler = async (event) => {
	const user = requireUser(event);
	if (!can(user.role, "content.edit")) {
		const authUser = await queryAsServer(api.auth.getUser, { osu_id: user.osu_id });
		if (authUser?.player_id !== event.params.id) error(403, tRequest()("errors.access.own_setup"));
	}
	const body = await parseBody(event.request, setupPatch);

	// The session's id goes last so nothing in the body could ever override it.
	await mutateAsServer(api.players.updateSetup, {
		...body,
		id: event.params.id,
		actor_osu_id: user.osu_id
	});
	return new Response(null, { status: 204 });
};
