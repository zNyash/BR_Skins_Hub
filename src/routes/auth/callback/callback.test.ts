import { isRedirect, type RequestEvent } from "@sveltejs/kit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./+server";

const { authorize, mutateAsServer } = vi.hoisted(() => ({
	authorize: vi.fn(),
	mutateAsServer: vi.fn()
}));

vi.mock("$env/static/private", () => ({
	OSU_CLIENT_ID: "1",
	OSU_CLIENT_SECRET: "secret",
	CURRENT_DOMAIN: "https://brskins.com"
}));
vi.mock("osu-api-extended", () => ({ auth: { authorize } }));
vi.mock("$lib/server/convex", () => ({ mutateAsServer }));
vi.mock("$lib/server/auth", () => ({
	createSessionToken: async () => "token",
	SESSION_COOKIE: "__Host-session",
	OAUTH_STATE_COOKIE: "__Host-oauth_state",
	POST_LOGIN_REDIRECT_COOKIE: "__Host-post_login_redirect",
	COOKIE_OPTIONS: { path: "/", httpOnly: true, secure: true, sameSite: "lax" }
}));

function callback(query: string, cookies: Record<string, string>) {
	const jar = new Map(Object.entries(cookies));
	const deleted = new Map<string, { secure?: boolean }>();
	const event = {
		url: new URL(`https://brskins.com/auth/callback?${query}`),
		locals: { locale: "en" },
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
	mutateAsServer.mockReset();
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

	it("restarts the login without a state cookie", async () => {
		const { event } = callback("code=c&state=abc", {});
		expect(await location(event)).toBe("/auth/login");
		expect(authorize).not.toHaveBeenCalled();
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
});
