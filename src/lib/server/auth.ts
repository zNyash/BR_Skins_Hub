import { error, redirect, type RequestEvent } from "@sveltejs/kit";
import { SignJWT, jwtVerify } from "jose";
import * as v from "valibot";
import { dev } from "$app/environment";
import { JWT_SECRET } from "$env/static/private";
import { env } from "$env/dynamic/private";
import { tRequest } from "$lib/i18n/server";
import { can, ownerOsuId, type Permission, type Role } from "$convex/lib/roles";

type SessionUser = { osu_id: number };
/** The signed-in person: the session's osu! id plus the role and Translator badge hooks.server.ts looked up. */
export type LocalUser = SessionUser & { role: Role | null; translator: boolean };

// --- Session cookie ---
/** `__Host-` makes browsers only accept it from this exact host, over https, for the whole site. */
export const SESSION_COOKIE = "__Host-session";
export const OAUTH_STATE_COOKIE = "__Host-oauth_state";
export const POST_LOGIN_REDIRECT_COOKIE = "__Host-post_login_redirect";
/** A LoginNotice for the next page load (see $lib/login-notice). */
export const LOGIN_NOTICE_COOKIE = "__Host-login_notice";

export const COOKIE_OPTIONS = { path: "/", httpOnly: true, secure: true, sameSite: "lax" } as const;

// --- Session tokens ---
const secret = new TextEncoder().encode(JWT_SECRET);
// Scope the token to its one job, so a token signed with the same secret for anything else
// can't pass as a session.
const ISSUER = "br-skins-hub";
const AUDIENCE = "br-skins-hub:session";
const sessionPayload = v.object({ osu_id: v.number() });

export async function createSessionToken(user: SessionUser): Promise<string> {
	return new SignJWT({ osu_id: user.osu_id })
		.setProtectedHeader({ alg: "HS256" })
		.setIssuer(ISSUER)
		.setAudience(AUDIENCE)
		.setIssuedAt()
		.setExpirationTime("30d")
		.sign(secret);
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
	try {
		const { payload } = await jwtVerify(token, secret, {
			issuer: ISSUER,
			audience: AUDIENCE,
			algorithms: ["HS256"]
		});
		const parsed = v.safeParse(sessionPayload, payload);
		return parsed.success ? { osu_id: parsed.output.osu_id } : null;
	} catch {
		return null;
	}
}

/** For handlers that only get a plain Request (UploadThing). SvelteKit routes use locals.user. */
export async function readSessionFromRequest(request: Request): Promise<SessionUser | null> {
	const cookies = request.headers.get("cookie") ?? "";
	const token = cookies.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`))?.[1];
	return token ? verifySessionToken(decodeURIComponent(token)) : null;
}

// --- Guards ---
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Under `bun run dev` only, a visitor with no session acts as the Owner, so nothing needs an
 * osu! login. `dev` is false in every build, so production still requires a real session.
 * Only on localhost: with `--host` anyone on the network could reach it, unless
 * DEV_LOGIN_ON_LAN=true says that's wanted (testing on a phone). */
export function devUser(url: URL): SessionUser | null {
	const osuId = ownerOsuId(env.OWNER_OSU_ID);
	if (!dev || !osuId) return null;
	if (!LOCAL_HOSTS.has(url.hostname) && env.DEV_LOGIN_ON_LAN !== "true") return null;
	return { osu_id: osuId };
}

export function requireUser(event: RequestEvent): LocalUser {
	if (!event.locals.user) error(401, tRequest()("errors.access.login"));
	return event.locals.user;
}

/** API routes: 401 without a login, 403 without the permission. Convex checks again. */
export function requirePermission(event: RequestEvent, permission: Permission): LocalUser {
	const user = requireUser(event);
	if (!can(user.role, permission, user.translator)) error(403, tRequest()("errors.access.denied"));
	return user;
}

export function hasPermission(locals: App.Locals, permission: Permission): boolean {
	return can(locals.user?.role, permission, locals.user?.translator);
}

/** Pages: the login page without a session, home without the permission. */
export function assertPermissionPage(locals: App.Locals, permission: Permission): void {
	if (!locals.user) redirect(302, "/auth/login");
	if (!can(locals.user.role, permission, locals.user.translator)) redirect(302, "/");
}
