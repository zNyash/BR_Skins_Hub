import { type RequestEvent } from "@sveltejs/kit";
import { redirect } from "@sveltejs/kit";
import { auth } from "osu-api-extended";
import { OSU_CLIENT_ID, OSU_CLIENT_SECRET, CURRENT_DOMAIN } from "$env/static/private";
import { api } from "$convex/_generated/api";
import {
	COOKIE_OPTIONS,
	createSessionToken,
	OAUTH_STATE_COOKIE,
	POST_LOGIN_REDIRECT_COOKIE,
	SESSION_COOKIE
} from "$lib/server/auth";
import { safeRedirectTarget } from "$lib/server/redirect";
import { mutateAsServer } from "$lib/server/convex";

export async function GET(event: RequestEvent) {
	const code = event.url.searchParams.get("code");
	if (!code) redirect(302, "/auth/login");

	// Must match the cookie set by /auth/login in this browser (login CSRF); one use only.
	const state = event.url.searchParams.get("state");
	const expected = event.cookies.get(OAUTH_STATE_COOKIE);
	event.cookies.delete(OAUTH_STATE_COOKIE, COOKIE_OPTIONS);
	if (!state || state !== expected) redirect(302, "/auth/login");

	// Fetch osu! profile
	const profile = await auth.authorize({
		code,
		client_id: Number(OSU_CLIENT_ID),
		client_secret: OSU_CLIENT_SECRET,
		redirect_url: `${CURRENT_DOMAIN}/auth/callback`
	});
	if (!profile) redirect(302, "/auth/login");

	await mutateAsServer(api.auth.upsertUser, {
		osu_id: profile.id,
		username: profile.username
	});

	// Logging in is a free, fresh osu! profile, so fully sync the player if they have a page.
	// Never create one here: players are only added by admins.
	await mutateAsServer(api.players.syncFromOsu, {
		osu_id: profile.id,
		name: profile.username,
		cover_url: profile.cover_url,
		previous_usernames: profile.previous_usernames ?? [],
		only_if_exists: true
	});

	const token = await createSessionToken({ osu_id: profile.id });

	// Create session token cookie
	event.cookies.set(SESSION_COOKIE, token, { ...COOKIE_OPTIONS, maxAge: 60 * 60 * 24 * 30 }); // 30 days

	// Go back where the login started. Checked again here: a cookie isn't proof /auth/login set it.
	const redirectTo = safeRedirectTarget(
		event.cookies.get(POST_LOGIN_REDIRECT_COOKIE) ?? null,
		CURRENT_DOMAIN
	);
	event.cookies.delete(POST_LOGIN_REDIRECT_COOKIE, COOKIE_OPTIONS);

	redirect(302, redirectTo);
}
