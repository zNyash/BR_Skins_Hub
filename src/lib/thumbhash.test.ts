import { describe, expect, it } from "vitest";
import { unzlibSync } from "fflate";
import { aspectRatio, encodePng, hashFromRgba, placeholderUrl } from "./thumbhash";

// A 100×56 picture: a left-to-right gradient, like a screenshot squeezed down.
function gradient(width = 100, height = 56) {
	const rgba = new Uint8Array(width * height * 4);
	for (let i = 0; i < width * height; i++) {
		rgba.set([((i % width) * 255) / width, 80, 160, 255], i * 4);
	}
	return { width, height, rgba };
}

const png = (url: string) => Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0));

describe("encodePng", () => {
	it("writes the signature, the size and RGBA rows behind the sub filter", () => {
		const bytes = encodePng(2, 1, new Uint8Array([1, 2, 3, 4, 5, 7, 9, 11]));
		expect([...bytes.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
		const view = new DataView(bytes.buffer);
		expect([view.getUint32(16), view.getUint32(20)]).toEqual([2, 1]);
		// IDAT comes right after IHDR (8 + 25 bytes): length, type, then the zlib data.
		const idatLength = view.getUint32(33);
		const rows = unzlibSync(bytes.subarray(41, 41 + idatLength));
		// Filter 1, the first pixel as is, then the second minus the first.
		expect([...rows]).toEqual([1, 1, 2, 3, 4, 4, 5, 6, 7]);
		expect(bytes[25]).toBe(6);
	});
});

describe("placeholderUrl", () => {
	it("turns a hash into a small PNG data URL", () => {
		const { width, height, rgba } = gradient();
		const url = placeholderUrl(hashFromRgba(width, height, rgba))!;
		expect(url.startsWith("data:image/png;base64,")).toBe(true);
		expect(url.length).toBeLessThan(1600);
		// About the picture's shape: wider than tall.
		const view = new DataView(png(url).buffer);
		expect(view.getUint32(16)).toBeGreaterThan(view.getUint32(20));
	});

	it("gives nothing for no hash or a broken one", () => {
		expect(placeholderUrl(undefined)).toBeUndefined();
		expect(placeholderUrl("")).toBeUndefined();
		expect(placeholderUrl("!!not base64")).toBeUndefined();
	});
});

describe("aspectRatio", () => {
	it("reads the image's shape from its hash, and falls back to 16:9", () => {
		expect(aspectRatio(hashFromRgba(100, 50, gradient(100, 50).rgba))).toBeCloseTo(2, 0);
		expect(aspectRatio(undefined)).toBe(16 / 9);
		expect(aspectRatio("not base64!")).toBe(16 / 9);
	});
});
