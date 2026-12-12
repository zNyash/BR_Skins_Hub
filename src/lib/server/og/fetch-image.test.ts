import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchImage } from "./fetch-image";

const respond = (body: BodyInit, init: ResponseInit) =>
	vi.stubGlobal(
		"fetch",
		vi.fn(async () => new Response(body, init))
	);

afterEach(() => vi.unstubAllGlobals());

describe("fetchImage", () => {
	it("inlines an image as a data URL", async () => {
		respond(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/png" } });
		expect(await fetchImage("https://x/a.png")).toBe("data:image/png;base64,AQID");
	});

	it("returns null for a page that isn't an image (a Drive download page)", async () => {
		respond("<html>", { headers: { "content-type": "text/html" } });
		expect(await fetchImage("https://x/a")).toBeNull();
	});

	it("returns null for an error status", async () => {
		respond("nope", { status: 404, headers: { "content-type": "image/png" } });
		expect(await fetchImage("https://x/a.png")).toBeNull();
	});

	it("gives up on a host that hangs", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(
				(_url: string, init: RequestInit) =>
					new Promise((_, reject) =>
						init.signal?.addEventListener("abort", () => reject(new Error("aborted")))
					)
			)
		);
		expect(await fetchImage("https://x/a.png", 20)).toBeNull();
	});
});
