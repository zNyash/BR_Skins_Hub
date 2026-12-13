import type { Handle, HandleServerError } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { SESSION_COOKIE, devUser, verifySessionToken } from "$lib/server/auth";
import { convex, queryAsServer } from "$lib/server/convex";
import { htmlLang, mergeDictionary, pickLocale } from "$lib/i18n/core";

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	event.locals.user = null;

	const session = (token ? await verifySessionToken(token) : null) ?? devUser();
	// Looked up once per request (role, Translator badge, saved language); every Convex write
	// checks the role again on its own. The dictionary fixes are fetched alongside.
	const [viewer, overrides] = await Promise.all([
		session ? queryAsServer(api.roles.viewer, { osu_id: session.osu_id }) : null,
		convex.query(api.translations.overrides, {})
	]);
	if (session && viewer) {
		event.locals.user = {
			osu_id: session.osu_id,
			role: viewer.role,
			translator: viewer.translator
		};
	}

	const locale = pickLocale({
		account: viewer?.locale,
		cookie: event.cookies.get("lang"),
		acceptLanguage: event.request.headers.get("accept-language")
	});
	event.locals.locale = locale;
	event.locals.dict = mergeDictionary(locale, overrides);

	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace("%lang%", htmlLang(locale))
	});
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
