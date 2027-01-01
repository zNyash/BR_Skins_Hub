import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { COOKIE_OPTIONS, requireUser, SESSION_COOKIE } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const DisableBody = v.object({ disabled: v.boolean() });
const DeleteBody = v.object({ username: v.pipe(v.string(), v.maxLength(64)) });

/** Hide the session's own page, or show it again. */
export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	const body = await parseBody(event.request, DisableBody);
	await mutateAsServer(api.players.setOwnDisabled, { ...body, actor_osu_id: user.osu_id });
	return new Response(null, { status: 204 });
};

/** Delete the session's own page; the typed username confirms it. */
export const DELETE: RequestHandler = async (event) => {
	const user = requireUser(event);
	const body = await parseBody(event.request, DeleteBody);
	await mutateAsServer(api.players.deleteOwn, { ...body, actor_osu_id: user.osu_id });
	// their sessions ended with the page
	event.cookies.delete(SESSION_COOKIE, COOKIE_OPTIONS);
	return new Response(null, { status: 204 });
};
