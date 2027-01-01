import { json } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { COOKIE_OPTIONS, requireUser, SESSION_COOKIE } from "$lib/server/auth";
import { mutateAsServer, queryAsServer } from "$lib/server/convex";
import type { SessionItem } from "$lib/types";
import type { RequestHandler } from "./$types";

/** Your own sessions, with the one this request came with marked. */
export const GET: RequestHandler = async (event) => {
	const user = requireUser(event);
	const sessions = await queryAsServer(api.sessions.mine, { actor_osu_id: user.osu_id });
	const items: SessionItem[] = sessions.map((s) => ({ ...s, current: s.id === user.session_id }));
	return json(items);
};

/** Log out everywhere, here too. */
export const DELETE: RequestHandler = async (event) => {
	const user = requireUser(event);
	await mutateAsServer(api.sessions.endAllOwn, { actor_osu_id: user.osu_id });
	event.cookies.delete(SESSION_COOKIE, COOKIE_OPTIONS);
	return new Response(null, { status: 204 });
};
