import { api } from "$convex/_generated/api";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import type { RequestHandler } from "./$types";

/** Marks every message in the signed-in player's inbox as read. */
export const PATCH: RequestHandler = async (event) => {
	const user = requireUser(event);
	await mutateAsServer(api.inbox.markAllRead, { actor_osu_id: user.osu_id });
	return new Response(null, { status: 204 });
};
