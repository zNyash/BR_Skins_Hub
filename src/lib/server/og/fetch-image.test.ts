import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchImage } from "./fetch-image";

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff, 0xe0];
const WEBP = [...new TextEncoder().encode("RIFF"), 0, 0, 0, 0, ...new TextEncoder().encode("WEBP")];

const respond = (body: BodyInit, init: ResponseInit) =>
	vi.stubGlobal(
		"fetch",
		vi.fn(async () => new Response(body, init))
	);
const base64 = (bytes: number[]) => Buffer.from(bytes).toString("base64");

afterEach(() => vi.unstubAllGlobals());

describe("fetchImage", () => {
	it("inlines an image as a data URL", async () => {
		respond(new Uint8Array(JPEG), { headers: { "content-type": "image/jpeg" } });
		expect(await fetchImage("https://x/a.jpg")).toBe(`data:image/jpeg;base64,${base64(JPEG)}`);
	});

	it("goes by the bytes, not the label (osu! serves PNG avatars as image/jpeg)", async () => {
		respond(new Uint8Array(PNG), { headers: { "content-type": "image/jpeg" } });
		expect(await fetchImage("https://a.ppy.sh/1")).toBe(`data:image/png;base64,${base64(PNG)}`);
	});

	it("returns null for formats the renderer can't draw", async () => {
		respond(new Uint8Array(WEBP), { headers: { "content-type": "image/webp" } });
		expect(await fetchImage("https://x/a.webp")).toBeNull();
	});

	it("returns null for a page that isn't an image (a Drive download page)", async () => {
		respond("<html>", { headers: { "content-type": "text/html" } });
		expect(await fetchImage("https://x/a")).toBeNull();
	});

	it("returns null for an error status", async () => {
		respond(new Uint8Array(PNG), { status: 404, headers: { "content-type": "image/png" } });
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
