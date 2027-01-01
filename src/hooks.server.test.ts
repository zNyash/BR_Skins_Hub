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
const mocks = vi.hoisted(() => ({
	viewer: vi.fn(),
	fixes: vi.fn(),
	mutateAsServer: vi.fn(),
	anonymousQuery: vi.fn()
}));
vi.mock("$lib/server/convex", () => ({
	queryAsServer: (fn: FunctionReference<"query">, args: unknown) =>
		getFunctionName(fn) === "translations:fixes" ? mocks.fixes() : mocks.viewer(args),
	mutateAsServer: mocks.mutateAsServer,
	convex: { query: mocks.anonymousQuery }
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
	const DAY = 24 * 60 * 60 * 1000;
	const moderator = (
		args: { session_id?: string; osu_id?: number },
		last_used_at = Date.now()
	) => ({
		osu_id: args.osu_id ?? 7,
		role: "moderator",
		translator: false,
		locale: null,
		last_used_at: args.session_id ? last_used_at : null
	});
	beforeEach(() => {
		mocks.viewer.mockReset().mockImplementation(async (args) => moderator(args));
		mocks.fixes.mockReset().mockResolvedValue([]);
		mocks.mutateAsServer.mockReset().mockResolvedValue(null);
		mocks.anonymousQuery.mockReset();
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
		expect(mocks.viewer).toHaveBeenCalledWith({ session_id: "s1" });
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
			mocks.viewer.mockResolvedValue(null);
			expectLoggedOut(await run(await signedIn()));
		});

		it("does the same with a token that doesn't check out, without asking Convex", async () => {
			expectLoggedOut(await run({ "__Host-session": "garbage" }));
			expect(mocks.viewer).not.toHaveBeenCalled();
		});

		it("does nothing for a visitor with no cookie", async () => {
			const { set, remove } = await run({});
			expect(set).not.toHaveBeenCalled();
			expect(remove).not.toHaveBeenCalled();
		});

		it("keeps the cookie when Convex is down, and fails the request", async () => {
			mocks.viewer.mockRejectedValue(new Error("convex down"));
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
			mocks.viewer.mockImplementation(async (args) => moderator(args, last_used_at));

		it("saves it once it's a day old", async () => {
			usedAt(Date.now() - DAY);
			await run(await signedIn());
			expect(mocks.mutateAsServer).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
				session_id: "s1",
				client: { country: "BR" }
			});
		});

		it("leaves a recent one alone", async () => {
			usedAt(Date.now() - DAY + 60_000);
			await run(await signedIn());
			expect(mocks.mutateAsServer).not.toHaveBeenCalled();
		});

		it("still serves the page when saving fails", async () => {
			const log = vi.spyOn(console, "error").mockImplementation(() => {});
			usedAt(Date.now() - DAY);
			mocks.mutateAsServer.mockRejectedValue(new Error("convex down"));
			const { event } = fakeEvent(await signedIn());
			const response = await handle({ event, resolve: async () => new Response("page") });
			expect(await response.text()).toBe("page");
			expect(log).toHaveBeenCalledOnce();
			log.mockRestore();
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
			const token = await createSessionToken("s1");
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
			mocks.viewer.mockResolvedValue({
				...moderator({ session_id: "s1" }),
				role: null,
				translator: true
			});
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
			mocks.viewer.mockResolvedValue(moderator({ session_id: "s1" }));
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

	describe("a page asking for its own public list", () => {
		async function ask(method: string, routeId: string, isSubRequest: boolean) {
			mocks.viewer.mockClear();
			// The session can't be found, which normally logs you out.
			mocks.viewer.mockResolvedValue(null);
			const token = await createSessionToken("s1");
			const cookies = {
				get: (name: string) => (name === "__Host-session" ? token : undefined),
				delete: vi.fn(),
				set: vi.fn()
			};
			const event = {
				cookies,
				request: { method, headers: new Headers() },
				url: new URL(routeId, "http://localhost:5173"),
				route: { id: routeId },
				isSubRequest,
				locals: {}
			} as unknown as RequestEvent;
			await handle({ event, resolve: async () => new Response() });
			return {
				looksUp: mocks.viewer.mock.calls.length > 0,
				logsOut: cookies.delete.mock.calls.length > 0
			};
		}

		it("skips the sign-in lookup without logging anyone out", async () => {
			const skipped = { looksUp: false, logsOut: false };
			expect(await ask("GET", "/api/players", true)).toEqual(skipped);
			expect(await ask("GET", "/api/skins", true)).toEqual(skipped);
		});

		it("looks up everything else", async () => {
			const checked = { looksUp: true, logsOut: true };
			expect(await ask("GET", "/api/players", false)).toEqual(checked);
			expect(await ask("POST", "/api/players", true)).toEqual(checked);
			expect(await ask("GET", "/api/activity", true)).toEqual(checked);
		});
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
			expect(mocks.mutateAsServer).not.toHaveBeenCalled();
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
