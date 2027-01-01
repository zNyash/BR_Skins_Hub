import { isRedirect, type RequestEvent } from "@sveltejs/kit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./+server";

const { authorize, mutateAsServer, createSessionToken } = vi.hoisted(() => ({
	authorize: vi.fn(),
	mutateAsServer: vi.fn(),
	createSessionToken: vi.fn(async () => "token")
}));

vi.mock("$env/static/private", () => ({
	OSU_CLIENT_ID: "1",
	OSU_CLIENT_SECRET: "secret",
	CURRENT_DOMAIN: "https://brskins.com"
}));
vi.mock("osu-api-extended", () => ({ auth: { authorize } }));
vi.mock("$lib/server/convex", () => ({ mutateAsServer }));
vi.mock("$lib/server/auth", () => ({
	createSessionToken,
	SESSION_COOKIE: "__Host-session",
	OAUTH_STATE_COOKIE: "__Host-oauth_state",
	POST_LOGIN_REDIRECT_COOKIE: "__Host-post_login_redirect",
	LOGIN_NOTICE_COOKIE: "__Host-login_notice",
	COOKIE_OPTIONS: { path: "/", httpOnly: true, secure: true, sameSite: "lax" }
}));

let nextIp = 0;

function callback(
	query: string,
	cookies: Record<string, string>,
	ip = `10.0.0.${nextIp++}`,
	user: { session_id: string } | null = null
) {
	const jar = new Map(Object.entries(cookies));
	const deleted = new Map<string, { secure?: boolean }>();
	const event = {
		url: new URL(`https://brskins.com/auth/callback?${query}`),
		locals: { locale: "en", user },
		request: {
			headers: new Headers({ "user-agent": "Firefox/133.0", "x-vercel-ip-country": "BR" })
		},
		getClientAddress: () => ip,
		cookies: {
			get: (name: string) => jar.get(name),
			set: (name: string, value: string) => jar.set(name, value),
			delete: (name: string, opts: { secure?: boolean }) => {
				deleted.set(name, opts);
				jar.delete(name);
			}
		}
	} as unknown as RequestEvent;
	return { event, jar, deleted };
}

async function location(event: RequestEvent) {
	try {
		await GET(event);
	} catch (err) {
		if (isRedirect(err)) return err.location;
		throw err;
	}
	throw new Error("expected a redirect");
}

beforeEach(() => {
	authorize.mockReset().mockResolvedValue({ id: 1, username: "Tester", cover_url: "" });
	mutateAsServer
		.mockReset()
		.mockResolvedValue({ session: true, outcome: "existing_player", session_id: "s1" });
	createSessionToken.mockClear();
});

describe("GET /auth/callback", () => {
	it("logs in when the state matches the cookie, and clears the cookie", async () => {
		const { event, jar } = callback("code=c&state=abc", { "__Host-oauth_state": "abc" });
		expect(await location(event)).toBe("/");
		expect(jar.get("__Host-session")).toBe("token");
		expect(jar.has("__Host-oauth_state")).toBe(false);
	});

	it("restarts the login when the state doesn't match", async () => {
		const { event, jar } = callback("code=c&state=evil", { "__Host-oauth_state": "abc" });
		expect(await location(event)).toBe("/auth/login");
		expect(authorize).not.toHaveBeenCalled();
		expect(jar.has("__Host-session")).toBe(false);
	});

	it("goes back to the page the login started from", async () => {
		const { event, jar } = callback("code=c&state=abc", {
			"__Host-oauth_state": "abc",
			"__Host-post_login_redirect": "https://brskins.com/skins"
		});
		expect(await location(event)).toBe("https://brskins.com/skins");
		expect(jar.has("__Host-post_login_redirect")).toBe(false);
	});

	it("ignores a redirect cookie pointing at another site", async () => {
		const { event } = callback("code=c&state=abc", {
			"__Host-oauth_state": "abc",
			"__Host-post_login_redirect": "https://evil.com/phish"
		});
		expect(await location(event)).toBe("/");
	});

	// A __Host- cookie is only deleted when the delete also says Secure; otherwise the browser keeps it.
	it("deletes the login cookies with Secure", async () => {
		const { event, deleted } = callback("code=c&state=abc", { "__Host-oauth_state": "abc" });
		await location(event);
		expect(deleted.get("__Host-oauth_state")?.secure).toBe(true);
		expect(deleted.get("__Host-post_login_redirect")?.secure).toBe(true);
	});

	it("sends a new player to their new page", async () => {
		mutateAsServer.mockResolvedValue({
			session: true,
			outcome: "created",
			player_osu_id: 1,
			session_id: "s1"
		});
		const { event, jar } = callback("code=c&state=abc", { "__Host-oauth_state": "abc" });
		expect(await location(event)).toBe("/player/1");
		expect(jar.get("__Host-session")).toBe("token");
	});

	it("starts no session while logins are paused, and says why", async () => {
		mutateAsServer.mockResolvedValue({ session: false, outcome: "blocked_paused" });
		const { event, jar } = callback("code=c&state=abc", { "__Host-oauth_state": "abc" });
		expect(await location(event)).toBe("/");
		expect(jar.has("__Host-session")).toBe(false);
		expect(jar.get("__Host-login_notice")).toContain("logins_paused");
	});

	it("logs in without a page and leaves a notice when the checks fail", async () => {
		mutateAsServer.mockResolvedValue({
			session: true,
			outcome: "no_page_checks",
			problem: "too_new",
			session_id: "s1"
		});
		const { event, jar } = callback("code=c&state=abc", {
			"__Host-oauth_state": "abc",
			"__Host-post_login_redirect": "https://brskins.com/skins"
		});
		expect(await location(event)).toBe("https://brskins.com/skins");
		expect(jar.get("__Host-session")).toBe("token");
		expect(jar.get("__Host-login_notice")).toContain("checks");
	});

	it("passes the account details osu! sent to the login decision", async () => {
		authorize.mockResolvedValue({
			id: 1,
			username: "Tester",
			cover_url: "",
			country_code: "BR",
			is_bot: false,
			is_restricted: false,
			join_date: "2020-01-01T00:00:00Z",
			statistics: { play_time: 90_000 },
			monthly_playcounts: [{ start_date: "2025-01-01", count: 3 }]
		});
		const { event } = callback("code=c&state=abc", { "__Host-oauth_state": "abc" });
		await location(event);
		expect(mutateAsServer.mock.calls[0][1].account).toEqual({
			country_code: "BR",
			is_bot: false,
			is_restricted: false,
			join_date: "2020-01-01T00:00:00Z",
			play_time: 90_000,
			monthly_playcounts: [{ start_date: "2025-01-01", count: 3 }]
		});
	});

	it("signs the session Convex made, for this browser and place", async () => {
		const { event } = callback("code=c&state=abc", { "__Host-oauth_state": "abc" });
		await location(event);
		expect(createSessionToken).toHaveBeenCalledWith("s1");
		expect(mutateAsServer.mock.calls[0][1].client).toEqual({ browser: "Firefox", country: "BR" });
		expect(mutateAsServer.mock.calls[0][1].replaces_session).toBeUndefined();
	});

	it("replaces the session this browser already had", async () => {
		const { event } = callback("code=c&state=abc", { "__Host-oauth_state": "abc" }, undefined, {
			session_id: "old"
		});
		await location(event);
		expect(mutateAsServer.mock.calls[0][1].replaces_session).toBe("old");
	});

	it("drops a leftover notice on a normal login", async () => {
		const { event, jar, deleted } = callback("code=c&state=abc", {
			"__Host-oauth_state": "abc",
			"__Host-login_notice": JSON.stringify({ kind: "session_ended" })
		});
		await location(event);
		expect(jar.has("__Host-login_notice")).toBe(false);
		expect(deleted.get("__Host-login_notice")?.secure).toBe(true);
	});

	it("fails rather than make a cookie with no session", async () => {
		mutateAsServer.mockResolvedValue({ session: true, outcome: "existing_player" });
		const { event, jar } = callback("code=c&state=abc", { "__Host-oauth_state": "abc" });
		await expect(GET(event)).rejects.toThrow("no session");
		expect(jar.has("__Host-session")).toBe(false);
	});

	it("sends an IP past 10 callbacks a minute home with a notice, without asking osu!", async () => {
		for (let i = 0; i < 10; i++) {
			const { event } = callback("code=c&state=abc", { "__Host-oauth_state": "abc" }, "9.9.9.9");
			await location(event);
		}
		authorize.mockClear();
		const { event, jar } = callback("code=c&state=abc", { "__Host-oauth_state": "abc" }, "9.9.9.9");
		// Not /auth/login: osu! would send an approved app straight back here, looping.
		expect(await location(event)).toBe("/");
		expect(jar.get("__Host-login_notice")).toContain("rate_limited");
		expect(authorize).not.toHaveBeenCalled();
	});
});
