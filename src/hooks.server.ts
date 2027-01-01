import type { Handle, HandleServerError, RequestEvent } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import {
	COOKIE_OPTIONS,
	LOGIN_NOTICE_COOKIE,
	SESSION_COOKIE,
	hasPermission,
	viewerArgs
} from "$lib/server/auth";
import { readClient } from "$lib/server/client-info";
import { mutateAsServer, queryAsServer } from "$lib/server/convex";
import { clearCache } from "$lib/server/cache";
import { writeClearsCache } from "$lib/server/cache-clearing";
import { htmlLang, mergeDictionary, pickLocale, type Override } from "$lib/i18n/core";
import { fixState } from "$lib/i18n/fix-state";
import { english } from "$lib/i18n/english";
import { tFor } from "$lib/i18n/server";
import { encodeNotice } from "$lib/login-notice";
import { lastUseIsOld } from "$convex/lib/sessions";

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

/** The cookie's session is gone: drop the cookie and say so on the next page load. */
function logOutEndedSession(event: RequestEvent) {
	event.cookies.delete(SESSION_COOKIE, COOKIE_OPTIONS);
	// A day, since the request that finds out may not be a page load.
	event.cookies.set(LOGIN_NOTICE_COOKIE, encodeNotice({ kind: "session_ended" }), {
		...COOKIE_OPTIONS,
		maxAge: 60 * 60 * 24
	});
}

/** Never fails the request: a missed save is picked up by a later one. */
async function saveLastUse(session_id: string, headers: Headers) {
	try {
		await mutateAsServer(api.sessions.touch, { session_id, client: readClient(headers) });
	} catch (e) {
		console.error("[sessions] couldn't save the last use", e);
	}
}

// Lists that are the same for everyone, which their pages also ask for while the server draws them.
const PUBLIC_LISTS = ["/api/players", "/api/skins"];

/** The page's own request already looked up who's asking, so this one skips a second lookup. */
const isPagesOwnList = (event: RequestEvent) =>
	event.isSubRequest && event.request.method === "GET" && PUBLIC_LISTS.includes(event.route.id!);

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;
	const skipsLookup = isPagesOwnList(event);
	// Skipped also means no token here: otherwise it would look like an ended session and log you out.
	const token = skipsLookup ? undefined : event.cookies.get(SESSION_COOKIE);
	const args = skipsLookup ? null : await viewerArgs(token, event.url);
	// Looked up once per request (person, role, Translator badge, saved language); every Convex
	// write checks the role again on its own.
	const viewer = args ? await queryAsServer(api.roles.viewer, args) : null;
	const session_id = args && "session_id" in args ? args.session_id : null;
	if (viewer) {
		event.locals.user = {
			osu_id: viewer.osu_id,
			role: viewer.role,
			translator: viewer.translator,
			session_id
		};
	} else if (token) {
		logOutEndedSession(event);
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

	const lastUse = viewer?.last_used_at;
	const dueSave = session_id && lastUse && lastUseIsOld(lastUse, Date.now());
	const [response] = await Promise.all([
		resolve(event, {
			transformPageChunk: ({ html }) => html.replace("%lang%", htmlLang(locale))
		}),
		dueSave ? saveLastUse(session_id, event.request.headers) : null
	]);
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
