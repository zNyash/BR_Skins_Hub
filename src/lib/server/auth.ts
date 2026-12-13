import { error, redirect, type RequestEvent } from "@sveltejs/kit";
import { SignJWT, jwtVerify } from "jose";
import * as v from "valibot";
import { dev } from "$app/environment";
import { ADMIN_OSU_IDS, JWT_SECRET } from "$env/static/private";

type SessionUser = { osu_id: number };

// --- Session cookie ---
/** `__Host-` makes browsers only accept it from this exact host, over https, for the whole site. */
export const SESSION_COOKIE = "__Host-session";
export const OAUTH_STATE_COOKIE = "__Host-oauth_state";
export const POST_LOGIN_REDIRECT_COOKIE = "__Host-post_login_redirect";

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
const adminIds = new Set(ADMIN_OSU_IDS.split(",").map(Number).filter(Boolean));

export const isAdmin = (osuId: number) => adminIds.has(osuId);

/** Under `bun run dev` only, a visitor with no session acts as the first admin, so nothing needs
 * an osu! login. `dev` is false in every build, so production still requires a real session. */
export function devUser(): SessionUser | null {
	const [osuId] = adminIds;
	return dev && osuId ? { osu_id: osuId } : null;
}

export function requireUser(event: RequestEvent): SessionUser {
	if (!event.locals.user) error(401, "You need to log in first");
	return event.locals.user;
}

export function requireAdmin(event: RequestEvent): SessionUser {
	const user = requireUser(event);
	if (!isAdmin(user.osu_id)) error(403, "Only admins can do this");
	return user;
}

export function assertAdminPage(locals: App.Locals): void {
	if (!locals.user) redirect(302, "/auth/login");
	if (!isAdmin(locals.user.osu_id)) redirect(302, "/");
}
