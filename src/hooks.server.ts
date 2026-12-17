import type { Handle, HandleServerError } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { SESSION_COOKIE, devUser, verifySessionToken } from "$lib/server/auth";
import { convex, queryAsServer } from "$lib/server/convex";
import { cachedQuery, clearCache } from "$lib/server/cache";
import { htmlLang, mergeDictionary, pickLocale, type Override } from "$lib/i18n/core";
import { english } from "$lib/i18n/english";
import { tFor } from "$lib/i18n/server";

// Logged when the fixes stop loading, not on every request while they're down.
let overridesFailing = false;

/** The dictionary fixes; without them the site still works in the repo's wording. */
async function loadOverrides(fresh: boolean): Promise<Override[]> {
	try {
		const overrides = fresh
			? await convex.query(api.translations.overrides, {})
			: await cachedQuery(api.translations.overrides, {});
		overridesFailing = false;
		return overrides;
	} catch (e) {
		if (!overridesFailing) console.error("[i18n] couldn't load the translation fixes", e);
		overridesFailing = true;
		return [];
	}
}

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	event.locals.user = null;

	const session = (token ? await verifySessionToken(token) : null) ?? devUser(event.url);
	// Looked up once per request (role, Translator badge, saved language); every Convex write
	// checks the role again on its own. The dictionary fixes are fetched alongside.
	const [viewer, overrides] = await Promise.all([
		session ? queryAsServer(api.roles.viewer, { osu_id: session.osu_id }) : null,
		// The dashboard (the Translations page among it) always reads them live.
		loadOverrides(event.url.pathname.startsWith("/dashboard"))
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

	const response = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace("%lang%", htmlLang(locale))
	});
	// A write may change what the cached public reads return.
	if (event.request.method !== "GET" && event.url.pathname.startsWith("/api/")) clearCache();
	return response;
};

// Runs only for unexpected errors (not error()/redirect()). `error` is the original thrown value,
// so logging it directly keeps details that SvelteKit's own "Error: {}" message loses.
export const handleError: HandleServerError = ({ error, event, status, message }) => {
	// Unknown urls land here too; they aren't crashes, so no log and no reference. The error page
	// recognizes SvelteKit's own "Not Found" and shows its translated heading instead.
	if (status === 404) return { message };

	const errorId = crypto.randomUUID().slice(0, 8);
	const kind = error instanceof Error ? error.name : `non-Error value (${typeof error})`;

	console.error(
		`[error ${errorId}] ${status} ${event.request.method} ${event.url.pathname} threw a ${kind}:`,
		error
	);

	// Never leak internals to the client, just a reference to look up in the logs.
	// Before the language is picked (a crash early in `handle`) the text is English.
	const t = event.locals?.dict ? tFor(event.locals) : english;
	return { message: t("errors.unexpected", { ref: errorId }), errorId };
};
