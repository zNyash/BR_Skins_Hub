import { api } from "$convex/_generated/api";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import type { RequestHandler } from "./$types";

export const DELETE: RequestHandler = async (event) => {
	const user = requireUser(event);
	await mutateAsServer(api.inbox.remove, { id: event.params.id, actor_osu_id: user.osu_id });
	return new Response(null, { status: 204 });
};
