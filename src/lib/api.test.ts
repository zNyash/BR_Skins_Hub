import { afterEach, describe, expect, it, vi } from "vitest";
import { english } from "$lib/i18n/english";
import { readErrorMessage, request } from "./api";

vi.mock("$lib/i18n/t.svelte", () => ({ t: english }));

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
	afterEach(() => vi.unstubAllGlobals());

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
});
