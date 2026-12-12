import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchImage } from "./fetch-image";

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff, 0xe0];
// A real 2×2 red WebP (the uploads host serves screenshots as WebP).
const WEBP = Buffer.from(
	"UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoCAAIAAgA0JaACdLoB+AADsAD+8MQL/yC5YXXI1/8gP+QH/ID/+PIAAAA=",
	"base64"
);
const BMP = [0x42, 0x4d, 0, 0, 0, 0];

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

	it("turns WebP into PNG, since the renderer can't draw WebP", async () => {
		respond(new Uint8Array(WEBP), { headers: { "content-type": "image/webp" } });
		const url = await fetchImage("https://x/a.webp");
		expect(url).toMatch(/^data:image\/png;base64,/);
		const png = Buffer.from(url!.split(",")[1], "base64");
		expect([...png.subarray(0, 4)]).toEqual(PNG.slice(0, 4));
		expect(png.readUInt32BE(16)).toBe(2);
	});

	it("returns null for formats it can't draw", async () => {
		respond(new Uint8Array(BMP), { headers: { "content-type": "image/bmp" } });
		expect(await fetchImage("https://x/a.bmp")).toBeNull();
	});

	it("returns null for a page that isn't an image (a Drive download page)", async () => {
		respond("<html>", { headers: { "content-type": "text/html" } });
		expect(await fetchImage("https://x/a")).toBeNull();
	});

	it("skips files too big to draw without reading them", async () => {
		respond(new Uint8Array(PNG), {
			headers: { "content-type": "image/png", "content-length": String(20e6) }
		});
		expect(await fetchImage("https://x/huge.png")).toBeNull();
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
