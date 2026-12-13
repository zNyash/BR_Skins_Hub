import type { Handle, HandleServerError } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { SESSION_COOKIE, devUser, verifySessionToken } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	event.locals.user = null;

	const session = (token ? await verifySessionToken(token) : null) ?? devUser();
	if (session) {
		// Looked up once per request; every Convex write checks the role again on its own.
		const role = await queryAsServer(api.roles.roleFor, { osu_id: session.osu_id });
		event.locals.user = { osu_id: session.osu_id, role };
	}

	return resolve(event);
};

// Runs only for unexpected errors (not error()/redirect()). `error` is the original thrown value,
// so logging it directly keeps details that SvelteKit's own "Error: {}" message loses.
export const handleError: HandleServerError = ({ error, event, status, message }) => {
	// Unknown urls land here too; they aren't crashes, so no log and no reference.
	if (status === 404) return { message };

	const errorId = crypto.randomUUID().slice(0, 8);
	const kind = error instanceof Error ? error.name : `non-Error value (${typeof error})`;

	console.error(
		`[error ${errorId}] ${status} ${event.request.method} ${event.url.pathname} threw a ${kind}:`,
		error
	);

	// Never leak internals to the client, just a reference to look up in the logs.
	return { message: `${message} (ref ${errorId})`, errorId };
};
