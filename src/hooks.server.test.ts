import { env as privateEnv } from "$env/dynamic/private";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RequestEvent } from "@sveltejs/kit";
import { createSessionToken } from "$lib/server/auth";
import { clearCache } from "$lib/server/cache";
import { handle, handleError } from "./hooks.server";

const env = vi.hoisted(() => ({ dev: false }));
vi.mock("$app/environment", () => env);
// The role comes from Convex; here every signed-in person is a moderator.
const convex = vi.hoisted(() => ({ query: vi.fn(async (): Promise<unknown> => []) }));
const server = vi.hoisted(() => ({ queryAsServer: vi.fn(), mutateAsServer: vi.fn() }));
vi.mock("$lib/server/convex", () => ({ ...server, convex }));
vi.mock("$lib/server/cache", () => ({ clearCache: vi.fn() }));

const event = { request: { method: "GET" }, url: new URL("http://localhost/nope") } as RequestEvent;

describe("handleError", () => {
	afterEach(() => vi.restoreAllMocks());

	it("passes 404s through without logging or a reference id", async () => {
		const log = vi.spyOn(console, "error").mockImplementation(() => {});
		const result = await handleError({
			error: new Error("x"),
			event,
			status: 404,
			message: "Not Found"
		});
		expect(result).toEqual({ message: "Not Found" });
		expect(log).not.toHaveBeenCalled();
	});

	it("logs crashes and returns a reference id", async () => {
		const log = vi.spyOn(console, "error").mockImplementation(() => {});
		const result = await handleError({
			error: new Error("boom"),
			event,
			status: 500,
			message: "Internal Error"
		});
		expect(result?.errorId).toMatch(/^[0-9a-f]{8}$/);
		expect(result?.message).toBe(`Something went wrong (ref ${result?.errorId})`);
		expect(log).toHaveBeenCalledOnce();
	});
});

describe("handle", () => {
	const DAY = 24 * 60 * 60 * 1000;
	const viewer = (args: { session_id?: string; osu_id?: number }, last_used_at = Date.now()) => ({
		osu_id: args.osu_id ?? 7,
		role: "moderator",
		translator: false,
		locale: null,
		last_used_at: args.session_id ? last_used_at : null
	});
	beforeEach(() => {
		server.queryAsServer.mockReset().mockImplementation(async (_, args) => viewer(args));
		server.mutateAsServer.mockReset().mockResolvedValue(null);
	});

	function fakeEvent(cookies: Record<string, string>, url = "http://localhost:5173/") {
		const set = vi.fn();
		const remove = vi.fn();
		const event = {
			cookies: { get: (name: string) => cookies[name], set, delete: remove },
			request: { headers: new Headers({ "x-vercel-ip-country": "BR" }) },
			url: new URL(url),
			route: { id: "/" },
			locals: {}
		} as unknown as RequestEvent;
		return { event, set, remove };
	}
	async function run(cookies: Record<string, string>, url?: string) {
		const fake = fakeEvent(cookies, url);
		await handle({ event: fake.event, resolve: async () => new Response() });
		return fake;
	}
	async function userFor(cookies: Record<string, string>, url?: string) {
		return (await run(cookies, url)).event.locals.user;
	}
	const signedIn = async () => ({ "__Host-session": await createSessionToken("s1") });

	it("signs in from the session cookie", async () => {
		expect(await userFor(await signedIn())).toEqual({
			osu_id: 7,
			role: "moderator",
			translator: false,
			session_id: "s1"
		});
		expect(server.queryAsServer).toHaveBeenCalledWith(expect.anything(), { session_id: "s1" });
	});

	describe("a session that ended", () => {
		function expectLoggedOut({ event, set, remove }: ReturnType<typeof fakeEvent>) {
			expect(event.locals.user).toBeNull();
			expect(remove).toHaveBeenCalledWith(
				"__Host-session",
				expect.objectContaining({ secure: true })
			);
			expect(set).toHaveBeenCalledWith(
				"__Host-login_notice",
				expect.stringContaining("session_ended"),
				expect.objectContaining({ secure: true })
			);
		}

		it("deletes the cookie and leaves a notice", async () => {
			server.queryAsServer.mockResolvedValue(null);
			expectLoggedOut(await run(await signedIn()));
		});

		it("does the same with a token that doesn't check out, without asking Convex", async () => {
			expectLoggedOut(await run({ "__Host-session": "garbage" }));
			expect(server.queryAsServer).not.toHaveBeenCalled();
		});

		it("does nothing for a visitor with no cookie", async () => {
			const { set, remove } = await run({});
			expect(set).not.toHaveBeenCalled();
			expect(remove).not.toHaveBeenCalled();
		});

		it("keeps the cookie when Convex is down, and fails the request", async () => {
			server.queryAsServer.mockRejectedValue(new Error("convex down"));
			const { event, set, remove } = fakeEvent(await signedIn());
			await expect(handle({ event, resolve: async () => new Response() })).rejects.toThrow(
				"convex down"
			);
			expect(set).not.toHaveBeenCalled();
			expect(remove).not.toHaveBeenCalled();
		});
	});

	describe("saving the last use", () => {
		const usedAt = (last_used_at: number) =>
			server.queryAsServer.mockImplementation(async (_, args) => viewer(args, last_used_at));

		it("saves it once it's a day old", async () => {
			usedAt(Date.now() - DAY);
			await run(await signedIn());
			expect(server.mutateAsServer).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
				session_id: "s1",
				client: { country: "BR" }
			});
		});

		it("leaves a recent one alone", async () => {
			usedAt(Date.now() - DAY + 60_000);
			await run(await signedIn());
			expect(server.mutateAsServer).not.toHaveBeenCalled();
		});

		it("still serves the page when saving fails", async () => {
			const log = vi.spyOn(console, "error").mockImplementation(() => {});
			usedAt(Date.now() - DAY);
			server.mutateAsServer.mockRejectedValue(new Error("convex down"));
			const { event } = fakeEvent(await signedIn());
			const response = await handle({ event, resolve: async () => new Response("page") });
			expect(await response.text()).toBe("page");
			expect(log).toHaveBeenCalledOnce();
			log.mockRestore();
		});
	});

	it("still picks the language when the translation fixes can't load", async () => {
		const log = vi.spyOn(console, "error").mockImplementation(() => {});
		convex.query.mockRejectedValueOnce(new Error("convex down"));
		const locals = {} as App.Locals;
		const event = {
			cookies: { get: (name: string) => (name === "lang" ? "pt" : undefined) },
			request: { headers: new Headers() },
			url: new URL("http://localhost:5173/"),
			route: { id: "/" },
			locals
		} as unknown as RequestEvent;
		await handle({ event, resolve: async () => new Response() });
		expect(locals.locale).toBe("pt");
		expect(locals.dict["errors.skin.not_found"]).toBe("Skin não encontrada");
		expect(log).toHaveBeenCalledOnce();
		log.mockRestore();
	});

	it("treats a cookie under the old name as logged out", async () => {
		const token = await createSessionToken("s1");
		expect(await userFor({ session: token })).toBeNull();
	});

	describe("clearing the cached pages", () => {
		async function clearsAfter(method: string, routeId: string | null, status: number) {
			vi.mocked(clearCache).mockClear();
			const event = {
				cookies: { get: () => undefined },
				request: { method, headers: new Headers() },
				url: new URL("http://localhost:5173/api/anything"),
				route: { id: routeId },
				locals: {}
			} as unknown as RequestEvent;
			await handle({ event, resolve: async () => new Response(null, { status }) });
			return vi.mocked(clearCache).mock.calls.length > 0;
		}

		it("clears after a saved change", async () => {
			expect(await clearsAfter("PATCH", "/api/me/profile", 204)).toBe(true);
			expect(await clearsAfter("POST", "/api/skins", 201)).toBe(true);
			expect(await clearsAfter("POST", "/api/skin-requests/[id]/approve", 200)).toBe(true);
		});

		it("keeps them on a read", async () => {
			expect(await clearsAfter("GET", "/api/devices", 200)).toBe(false);
		});

		it.each([400, 401, 403, 404, 429])(
			"keeps them when the write is refused (%i)",
			async (status) => {
				expect(await clearsAfter("PATCH", "/api/me/profile", status)).toBe(false);
			}
		);

		it("clears after a crash, since the change may have been saved before it", async () => {
			expect(await clearsAfter("PATCH", "/api/me/profile", 500)).toBe(true);
		});

		it("keeps them on an address the site doesn't have", async () => {
			expect(await clearsAfter("POST", null, 404)).toBe(false);
		});

		it.each(["/api/players/[id]/views", "/api/skins/[id]/download", "/api/me/locale"])(
			"keeps them after a visitor's count or language change (%s)",
			async (routeId) => {
				expect(await clearsAfter("POST", routeId, 200)).toBe(false);
				expect(await clearsAfter("POST", routeId, 500)).toBe(false);
			}
		);

		it.each([
			"/api/me/inbox",
			"/api/me/inbox/[id]",
			"/api/me/skin-requests",
			"/api/reports",
			"/api/roadmap/[id]/move",
			"/api/translations",
			"/api/uploadthing",
			"/api/me/sessions",
			"/api/me/sessions/[id]",
			"/api/sessions/[osuId]"
		])("keeps them after a write the public pages don't show (%s)", async (routeId) => {
			expect(await clearsAfter("POST", routeId, 204)).toBe(false);
		});
	});

	describe("in dev", () => {
		afterEach(() => (env.dev = false));

		it("acts as the Owner without a session", async () => {
			env.dev = true;
			expect(await userFor({})).toEqual({
				osu_id: expect.any(Number),
				role: "moderator",
				translator: false,
				session_id: null
			});
			expect(server.mutateAsServer).not.toHaveBeenCalled();
		});

		it("not for a visitor on the network, unless DEV_LOGIN_ON_LAN is on", async () => {
			env.dev = true;
			expect(await userFor({}, "http://192.168.0.5:5173/")).toBeNull();
			privateEnv.DEV_LOGIN_ON_LAN = "true";
			expect(await userFor({}, "http://192.168.0.5:5173/")).toMatchObject({
				osu_id: expect.any(Number)
			});
			delete privateEnv.DEV_LOGIN_ON_LAN;
		});

		it("still prefers a real session", async () => {
			env.dev = true;
			expect(await userFor(await signedIn())).toEqual({
				osu_id: 7,
				role: "moderator",
				translator: false,
				session_id: "s1"
			});
		});
	});
});
