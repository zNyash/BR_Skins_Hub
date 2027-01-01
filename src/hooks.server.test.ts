import { env as privateEnv } from "$env/dynamic/private";
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RequestEvent } from "@sveltejs/kit";
import { createSessionToken } from "$lib/server/auth";
import { en } from "$lib/i18n/dict";
import { clearCache } from "$lib/server/cache";
import { handle, handleError } from "./hooks.server";

const env = vi.hoisted(() => ({ dev: false }));
vi.mock("$app/environment", () => env);
// The role comes from Convex; here every signed-in person is a moderator.
const moderator = { role: "moderator", translator: false, locale: null };
const mocks = vi.hoisted(() => ({
	viewer: vi.fn(async (): Promise<unknown> => null),
	fixes: vi.fn(async (): Promise<unknown> => []),
	anonymousQuery: vi.fn()
}));
vi.mock("$lib/server/convex", () => ({
	queryAsServer: (fn: FunctionReference<"query">) =>
		getFunctionName(fn) === "translations:fixes" ? mocks.fixes() : mocks.viewer(),
	convex: { query: mocks.anonymousQuery }
}));
beforeEach(() => {
	vi.clearAllMocks();
	mocks.viewer.mockResolvedValue(moderator);
	mocks.fixes.mockResolvedValue([]);
});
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

	describe("translation fixes", () => {
		const key = "errors.skin.not_found";
		const repoText = "Skin não encontrada";
		const fix = {
			key,
			locale: "pt",
			text: "Cadê a skin?",
			base_en: en[key].text,
			base_pt: repoText
		};

		async function localsFor({ signedIn = true, path = "/" } = {}) {
			const token = await createSessionToken({ osu_id: 7 });
			const cookies: Record<string, string> = {
				lang: "pt",
				...(signedIn && { "__Host-session": token })
			};
			const locals = {} as App.Locals;
			const event = {
				cookies: { get: (name: string) => cookies[name] },
				request: { headers: new Headers() },
				url: new URL(path, "http://localhost:5173"),
				route: { id: path },
				locals
			} as unknown as RequestEvent;
			await handle({ event, resolve: async () => new Response() });
			return locals;
		}

		beforeEach(() => {
			mocks.viewer.mockResolvedValue({ role: null, translator: true, locale: null });
			mocks.fixes.mockResolvedValue([fix]);
		});

		it("show to a Translator before they're published", async () => {
			expect((await localsFor()).dict[key]).toBe("Cadê a skin?");
		});

		it("don't show while out of date, since they won't be published", async () => {
			mocks.fixes.mockResolvedValue([{ ...fix, base_pt: "Antigo" }]);
			expect((await localsFor()).dict[key]).toBe(repoText);
		});

		it("cost visitors, other staff and API calls no query", async () => {
			expect((await localsFor({ signedIn: false })).dict[key]).toBe(repoText);
			expect(mocks.viewer).not.toHaveBeenCalled();
			await localsFor({ path: "/api/translations" });
			mocks.viewer.mockResolvedValue(moderator);
			expect((await localsFor()).dict[key]).toBe(repoText);
			expect(mocks.fixes).not.toHaveBeenCalled();
			expect(mocks.anonymousQuery).not.toHaveBeenCalled();
		});

		it("fall back to the repo's text when they can't load", async () => {
			const log = vi.spyOn(console, "error").mockImplementation(() => {});
			mocks.fixes.mockRejectedValueOnce(new Error("convex down"));
			const locals = await localsFor();
			expect(locals.locale).toBe("pt");
			expect(locals.dict[key]).toBe(repoText);
			expect(log).toHaveBeenCalledOnce();
			log.mockRestore();
		});
	});

	it("skips the sign-in lookup only when a page asks for its own public list", async () => {
		const token = await createSessionToken({ osu_id: 7 });
		async function looksUp(method: string, routeId: string, isSubRequest: boolean) {
			mocks.viewer.mockClear();
			const event = {
				cookies: { get: (name: string) => (name === "__Host-session" ? token : undefined) },
				request: { method, headers: new Headers() },
				url: new URL(routeId, "http://localhost:5173"),
				route: { id: routeId },
				isSubRequest,
				locals: {}
			} as unknown as RequestEvent;
			await handle({ event, resolve: async () => new Response() });
			return mocks.viewer.mock.calls.length > 0;
		}
		expect(await looksUp("GET", "/api/players", true)).toBe(false);
		expect(await looksUp("GET", "/api/players", false)).toBe(true);
		expect(await looksUp("POST", "/api/players", true)).toBe(true);
		expect(await looksUp("GET", "/api/activity", true)).toBe(true);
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
