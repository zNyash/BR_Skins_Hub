import { type RequestEvent } from "@sveltejs/kit";
import { redirect } from "@sveltejs/kit";
import { auth } from "osu-api-extended";
import { OSU_CLIENT_ID, OSU_CLIENT_SECRET, CURRENT_DOMAIN } from "$env/static/private";
import { api } from "$convex/_generated/api";
import {
	COOKIE_OPTIONS,
	createSessionToken,
	LOGIN_NOTICE_COOKIE,
	OAUTH_STATE_COOKIE,
	POST_LOGIN_REDIRECT_COOKIE,
	SESSION_COOKIE
} from "$lib/server/auth";
import { safeRedirectTarget } from "$lib/server/redirect";
import { mutateAsServer } from "$lib/server/convex";
import { readClient } from "$lib/server/client-info";
import { SESSION_DAYS } from "$convex/lib/sessions";
import { createRateLimiter } from "$lib/server/rate-limit";
import { encodeNotice, noticeFor } from "$lib/login-notice";

const rateLimiter = createRateLimiter({ key: "oauth-callback", maxRequests: 10, windowMs: 60_000 });

/** The parts of the /me profile the page checks read; osu! leaves the stats out for some accounts. */
type MeProfile = {
	country_code?: string;
	is_bot?: boolean;
	is_restricted?: boolean;
	join_date?: string;
	statistics?: { play_time?: number | null } | null;
	monthly_playcounts?: { start_date: string; count: number }[] | null;
};

function accountOf(profile: MeProfile) {
	return {
		country_code: profile.country_code ?? "",
		is_bot: profile.is_bot ?? false,
		is_restricted: profile.is_restricted ?? false,
		join_date: profile.join_date ?? "",
		play_time: profile.statistics?.play_time ?? null,
		monthly_playcounts:
			profile.monthly_playcounts?.map(({ start_date, count }) => ({ start_date, count })) ?? null
	};
}

export async function GET(event: RequestEvent) {
	// Before anything reaches osu!, so a flood of callbacks costs nothing but this check.
	// Home with a notice, not back to /auth/login: osu! sends an app it already approved straight
	// back here, so that would loop. Many Brazilian phones share one carrier IP, hence the notice.
	if (!rateLimiter.allow(event)) {
		event.cookies.set(LOGIN_NOTICE_COOKIE, encodeNotice({ kind: "rate_limited" }), {
			...COOKIE_OPTIONS,
			maxAge: 120
		});
		redirect(302, "/");
	}

	const code = event.url.searchParams.get("code");
	if (!code) redirect(302, "/auth/login");

	// Must match the cookie set by /auth/login in this browser (login CSRF); one use only.
	const state = event.url.searchParams.get("state");
	const expected = event.cookies.get(OAUTH_STATE_COOKIE);
	event.cookies.delete(OAUTH_STATE_COOKIE, COOKIE_OPTIONS);
	if (!state || state !== expected) redirect(302, "/auth/login");

	const profile = await auth.authorize({
		code,
		client_id: Number(OSU_CLIENT_ID),
		client_secret: OSU_CLIENT_SECRET,
		redirect_url: `${CURRENT_DOMAIN}/auth/callback`
	});
	if (!profile) redirect(302, "/auth/login");

	// Decides the session and the player page in one go: logins paused, the BR checks, the cap.
	const result = await mutateAsServer(api.auth.login, {
		osu_id: profile.id,
		username: profile.username,
		locale: event.locals.locale,
		cover_url: profile.cover_url,
		avatar_url: profile.avatar_url,
		previous_usernames: profile.previous_usernames ?? [],
		account: accountOf(profile as MeProfile),
		client: readClient(event.request.headers),
		replaces_session: event.locals.user?.session_id ?? undefined
	});

	const notice = noticeFor(result);
	if (notice) {
		event.cookies.set(LOGIN_NOTICE_COOKIE, encodeNotice(notice), {
			...COOKIE_OPTIONS,
			maxAge: 120
		});
	} else {
		// e.g. "your session ended", left by this same login's first request
		event.cookies.delete(LOGIN_NOTICE_COOKIE, COOKIE_OPTIONS);
	}
	if (!result.session) {
		event.cookies.delete(POST_LOGIN_REDIRECT_COOKIE, COOKIE_OPTIONS);
		redirect(302, "/");
	}

	if (!result.session_id) throw new Error("login allowed a session but made no session");
	const token = await createSessionToken(result.session_id);
	const maxAge = 60 * 60 * 24 * SESSION_DAYS;
	event.cookies.set(SESSION_COOKIE, token, { ...COOKIE_OPTIONS, maxAge });

	// A new page is where a new player goes first.
	if (result.outcome === "created") {
		event.cookies.delete(POST_LOGIN_REDIRECT_COOKIE, COOKIE_OPTIONS);
		redirect(302, `/player/${result.player_osu_id}`);
	}

	// Go back where the login started. Checked again here: a cookie isn't proof /auth/login set it.
	const redirectTo = safeRedirectTarget(
		event.cookies.get(POST_LOGIN_REDIRECT_COOKIE) ?? null,
		CURRENT_DOMAIN
	);
	event.cookies.delete(POST_LOGIN_REDIRECT_COOKIE, COOKIE_OPTIONS);

	redirect(302, redirectTo);
}
