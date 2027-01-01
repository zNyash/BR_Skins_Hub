import { afterEach, describe, expect, it, vi } from "vitest";
import { english } from "$lib/i18n/english";
import { readErrorMessage, request } from "./api";

vi.mock("$lib/i18n/t.svelte", () => ({ t: english }));
const expireCopy = vi.hoisted(() => vi.fn());
vi.mock("$lib/kept-copy.svelte", () => ({ expireCopy }));

const response = (body: string, status: number, contentType = "application/json") =>
	new Response(body, { status, headers: { "Content-Type": contentType } });

describe("readErrorMessage", () => {
	it("uses the message from a SvelteKit error() json body", async () => {
		const res = response(JSON.stringify({ message: "Too many requests, try again in 42s" }), 429);
		expect(await readErrorMessage(res)).toBe("Too many requests, try again in 42s");
	});

	it("falls back to the status when the body is empty or unhelpful", async () => {
		expect(await readErrorMessage(response("", 500, "text/plain"))).toBe("Request failed (500)");
		expect(await readErrorMessage(response("{}", 502))).toBe("Request failed (502)");
	});
});

describe("request", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		expireCopy.mockReset();
	});

	const stubFetch = (res: Response) => {
		const fetch = vi.fn().mockResolvedValue(res);
		vi.stubGlobal("fetch", fetch);
		return fetch;
	};

	it("rejects with the backend's message", async () => {
		stubFetch(response(JSON.stringify({ message: "download_url must be a valid URL" }), 400));
		await expect(request("/api/x", { method: "PATCH", body: {} })).rejects.toThrow(
			"download_url must be a valid URL"
		);
	});

	it("rejects with the response's status", async () => {
		stubFetch(response(JSON.stringify({ message: "Player not found" }), 404));
		await expect(request("/api/x")).rejects.toMatchObject({ status: 404 });
	});

	const noContent = () => new Response(null, { status: 204 });

	it.each([
		["POST", "/api/me/skins"],
		["POST", "/api/me/page"],
		["PATCH", "/api/me/profile"],
		["PATCH", "/api/players/p1/setup"],
		["PATCH", "/api/players/p1/skins/s1"]
	])("%s %s makes the dashboard's lists refresh", async (method, path) => {
		stubFetch(noContent());
		await request(path, { method });
		expect(expireCopy).toHaveBeenCalledWith("/api/dashboard/lists");
	});

	it("leaves the dashboard's lists alone after a read, a failed write or an unrelated one", async () => {
		stubFetch(noContent());
		await request("/api/players/p1");
		await request("/api/me/inbox", { method: "PATCH" });
		stubFetch(response("{}", 500));
		await expect(request("/api/me/skins", { method: "POST" })).rejects.toThrow();
		expect(expireCopy).not.toHaveBeenCalled();
	});
});
