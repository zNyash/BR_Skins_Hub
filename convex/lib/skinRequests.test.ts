import { describe, expect, it } from "vitest";
import { imageUrls, normalizeSkinName, previewOrder, type RequestImages } from "./skinRequests";

const images: RequestImages = {
	gameplay_1: "g1",
	gameplay_2: "g2",
	song_select: "ss",
	mods: "m",
	result_top: "rt",
	result_bottom: "rb"
};

describe("previewOrder", () => {
	it("returns kept slots in slot order whatever order keep has", () => {
		expect(
			previewOrder(images, [
				"result_bottom",
				"song_select",
				"mods",
				"gameplay_1",
				"result_top",
				"gameplay_2"
			])
		).toEqual(["g1", "g2", "ss", "m", "rt", "rb"]);
	});

	it("returns nothing when nothing is kept", () => {
		expect(previewOrder(images, [])).toEqual([]);
	});

	it("skips a kept slot that has no image", () => {
		const some: RequestImages = { gameplay_1: "g1", song_select: "ss" };
		expect(previewOrder(some, ["mods", "song_select"])).toEqual(["ss"]);
	});
});

describe("imageUrls", () => {
	it("lists every url in slot order", () => {
		expect(imageUrls({ song_select: "ss", gameplay_1: "g1", mods: "m" })).toEqual([
			"g1",
			"ss",
			"m"
		]);
	});
});

describe("normalizeSkinName", () => {
	it("ignores case, extra spaces and edges", () => {
		expect(normalizeSkinName("  Rafis  Blue ")).toBe(normalizeSkinName("rafis blue"));
	});
});
