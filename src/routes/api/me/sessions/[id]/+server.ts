import { api } from "$convex/_generated/api";
import { COOKIE_OPTIONS, requireUser, SESSION_COOKIE } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import type { RequestHandler } from "./$types";

/** End one of your own sessions. */
export const DELETE: RequestHandler = async (event) => {
	const user = requireUser(event);
	const { id } = event.params;
	await mutateAsServer(api.sessions.endOwn, { actor_osu_id: user.osu_id, id });
	if (id === user.session_id) event.cookies.delete(SESSION_COOKIE, COOKIE_OPTIONS);
	return new Response(null, { status: 204 });
};
