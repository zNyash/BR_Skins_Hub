import { env as privateEnv } from "$env/dynamic/private";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RequestEvent } from "@sveltejs/kit";
import { createSessionToken } from "$lib/server/auth";
import { clearCache } from "$lib/server/cache";
import { handle, handleError } from "./hooks.server";

const env = vi.hoisted(() => ({ dev: false }));
vi.mock("$app/environment", () => env);
// The role comes from Convex; here every signed-in person is a moderator.
const convex = vi.hoisted(() => ({ query: vi.fn(async (): Promise<unknown> => []) }));
vi.mock("$lib/server/convex", () => ({
	queryAsServer: vi.fn(async () => ({ role: "moderator", translator: false, locale: null })),
	convex
}));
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
	async function userFor(cookies: Record<string, string>, url = "http://localhost:5173/") {
		const locals = {} as App.Locals;
		const event = {
			cookies: { get: (name: string) => cookies[name] },
			request: { headers: new Headers() },
			url: new URL(url),
			route: { id: "/" },
			locals
		} as unknown as RequestEvent;
		await handle({ event, resolve: async () => new Response() });
		return locals.user;
	}

	it("signs in from the session cookie", async () => {
		const token = await createSessionToken({ osu_id: 7 });
		expect(await userFor({ "__Host-session": token })).toEqual({
			osu_id: 7,
			role: "moderator",
			translator: false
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
		const token = await createSessionToken({ osu_id: 7 });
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
			"/api/uploadthing"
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
				translator: false
			});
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
			const token = await createSessionToken({ osu_id: 7 });
			expect(await userFor({ "__Host-session": token })).toEqual({
				osu_id: 7,
				role: "moderator",
				translator: false
			});
		});
	});
});
