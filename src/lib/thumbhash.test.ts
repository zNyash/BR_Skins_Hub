import { describe, expect, it } from "vitest";
import { unzlibSync } from "fflate";
import { encodePng, hashFromRgba, placeholderUrl } from "./thumbhash";

// A 100×56 picture: a left-to-right gradient, like a screenshot squeezed down.
function gradient(width = 100, height = 56) {
	const rgba = new Uint8Array(width * height * 4);
	for (let i = 0; i < width * height; i++) {
		rgba.set([((i % width) * 255) / width, 80, 160, 255], i * 4);
	}
	return { width, height, rgba };
}

const png = (url: string) => Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0));

describe("hashFromRgba", () => {
	it("makes a short base64 hash", () => {
		const { width, height, rgba } = gradient();
		const hash = hashFromRgba(width, height, rgba);
		expect(hash).toMatch(/^[A-Za-z0-9+/]+=*$/);
		expect(hash.length).toBeLessThan(40);
	});
});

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

	it("drops the alpha channel when every pixel is opaque", () => {
		const bytes = encodePng(1, 1, new Uint8Array([10, 20, 30, 255]));
		expect(bytes[25]).toBe(2);
		const idatLength = new DataView(bytes.buffer).getUint32(33);
		expect([...unzlibSync(bytes.subarray(41, 41 + idatLength))]).toEqual([1, 10, 20, 30]);
	});

	it("ends with IEND and its fixed checksum", () => {
		const bytes = encodePng(1, 1, new Uint8Array(4));
		expect([...bytes.subarray(-8)]).toEqual([0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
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
