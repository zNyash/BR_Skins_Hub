import { redirect } from "@sveltejs/kit";
import { auth } from "osu-api-extended";
import { CURRENT_DOMAIN, OSU_CLIENT_ID } from "$env/static/private";
import { COOKIE_OPTIONS, OAUTH_STATE_COOKIE, POST_LOGIN_REDIRECT_COOKIE } from "$lib/server/auth";
import { safeRedirectTarget } from "$lib/server/redirect";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = (event) => {
	// Remember where to go back after login (read and cleared in /auth/callback).
	event.cookies.set(
		POST_LOGIN_REDIRECT_COOKIE,
		safeRedirectTarget(event.url.searchParams.get("from"), CURRENT_DOMAIN),
		{ ...COOKIE_OPTIONS, maxAge: 60 * 10 }
	);

	// osu! sends this back to /auth/callback, which only accepts it from the browser that started
	// the login, so nobody can finish a login of their own in someone else's browser.
	const state = crypto.randomUUID();
	event.cookies.set(OAUTH_STATE_COOKIE, state, { ...COOKIE_OPTIONS, maxAge: 60 * 10 });

	const oauthUrl = auth.build_url({
		client_id: Number(OSU_CLIENT_ID),
		redirect_url: `${CURRENT_DOMAIN}/auth/callback`,
		scopes: ["identify"],
		state
	});

	redirect(302, oauthUrl);
};
