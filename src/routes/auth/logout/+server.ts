import { type RequestEvent } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { COOKIE_OPTIONS, LOGIN_NOTICE_COOKIE, SESSION_COOKIE } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";

export async function POST(event: RequestEvent) {
	// The session goes first: if that fails, the cookie stays and the person can try again.
	const session_id = event.locals.user?.session_id;
	if (session_id) await mutateAsServer(api.sessions.end, { session_id });

	event.cookies.delete(SESSION_COOKIE, COOKIE_OPTIONS);
	event.cookies.delete(LOGIN_NOTICE_COOKIE, COOKIE_OPTIONS);
	return new Response(null, { status: 204 });
}
