import { env as privateEnv } from "$env/dynamic/private";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RequestEvent } from "@sveltejs/kit";
import { createSessionToken } from "$lib/server/auth";
import { mergeDictionary } from "$lib/i18n/core";
import { handle, handleError } from "./hooks.server";

const env = vi.hoisted(() => ({ dev: false }));
vi.mock("$app/environment", () => env);
// The role comes from Convex; here every signed-in person is a moderator.
const convex = vi.hoisted(() => ({ query: vi.fn(async (): Promise<unknown> => []) }));
vi.mock("$lib/server/convex", () => ({
	queryAsServer: vi.fn(async () => ({ role: "moderator", translator: false, locale: null })),
	convex
}));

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

	it("words the message in the visitor's language", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const locals = { locale: "pt", dict: mergeDictionary("pt", []) } as App.Locals;
		const result = await handleError({
			error: new Error("boom"),
			event: { ...event, locals },
			status: 500,
			message: "Internal Error"
		});
		expect(result?.message).toBe(`Algo deu errado (ref ${result?.errorId})`);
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

	it("still picks the language when the translation fixes can't load", async () => {
		const log = vi.spyOn(console, "error").mockImplementation(() => {});
		convex.query.mockRejectedValueOnce(new Error("convex down"));
		const locals = {} as App.Locals;
		const event = {
			cookies: { get: (name: string) => (name === "lang" ? "pt" : undefined) },
			request: { headers: new Headers() },
			url: new URL("http://localhost:5173/"),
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
