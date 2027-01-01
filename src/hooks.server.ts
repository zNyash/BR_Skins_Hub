import type { Handle, HandleServerError, RequestEvent } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { SESSION_COOKIE, devUser, hasPermission, verifySessionToken } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";
import { clearCache } from "$lib/server/cache";
import { writeClearsCache } from "$lib/server/cache-clearing";
import { htmlLang, mergeDictionary, pickLocale, type Override } from "$lib/i18n/core";
import { fixState } from "$lib/i18n/fix-state";
import { english } from "$lib/i18n/english";
import { tFor } from "$lib/i18n/server";

// Logged when the fixes stop loading, not on every request while they're down.
let previewFailing = false;

/**
 * The fixes still to be published, which the people who make them see on the whole site. Without
 * them the site still works in the repo's wording.
 */
async function loadPreview(osuId: number): Promise<Override[]> {
	try {
		const fixes = await queryAsServer(api.translations.fixes, { actor_osu_id: osuId });
		previewFailing = false;
		return fixes.filter((fix) => fixState(fix) === "waiting");
	} catch (e) {
		if (!previewFailing) console.error("[i18n] couldn't load the translation fixes", e);
		previewFailing = true;
		return [];
	}
}

async function findSession(event: RequestEvent) {
	const token = event.cookies.get(SESSION_COOKIE);
	return (token ? await verifySessionToken(token) : null) ?? devUser(event.url);
}

// Lists that are the same for everyone, which their pages also ask for while the server draws them.
const PUBLIC_LISTS = ["/api/players", "/api/skins"];

/** The page's own request already looked up who's asking, so this one skips a second lookup. */
const isPagesOwnList = (event: RequestEvent) =>
	event.isSubRequest && event.request.method === "GET" && PUBLIC_LISTS.includes(event.route.id!);

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;
	const session = isPagesOwnList(event) ? null : await findSession(event);
	// Looked up once per request (role, Translator badge, saved language); every Convex write
	// checks the role again on its own.
	const viewer = session ? await queryAsServer(api.roles.viewer, { osu_id: session.osu_id }) : null;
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
	const isPage = !event.url.pathname.startsWith("/api/");
	const previewsFixes = isPage && hasPermission(event.locals, "translations.edit");
	const preview = previewsFixes ? await loadPreview(event.locals.user!.osu_id) : [];
	event.locals.dict = mergeDictionary(locale, preview);

	const response = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace("%lang%", htmlLang(locale))
	});
	if (writeClearsCache(event.request.method, event.route.id, response.status)) clearCache();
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
