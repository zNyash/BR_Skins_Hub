import { env as privateEnv } from "$env/dynamic/private";
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RequestEvent } from "@sveltejs/kit";
import { createSessionToken } from "$lib/server/auth";
import { en } from "$lib/i18n/dict";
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

	it("treats a cookie under the old name as logged out", async () => {
		const token = await createSessionToken({ osu_id: 7 });
		expect(await userFor({ session: token })).toBeNull();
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
