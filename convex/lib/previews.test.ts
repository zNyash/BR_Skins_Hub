import { describe, expect, it } from "vitest";
import { alignHashes } from "./previews";

describe("alignHashes", () => {
	it("keeps each hash with its image through a reorder", () => {
		const before = { preview_images: ["a", "b", "c"], preview_hashes: ["ha", "hb", "hc"] };
		expect(alignHashes(["c", "a", "b"], before)).toEqual(["hc", "ha", "hb"]);
	});

	it("drops the hashes of removed images and leaves new ones empty", () => {
		const before = { preview_images: ["a", "b"], preview_hashes: ["ha", "hb"] };
		expect(alignHashes(["b", "new"], before)).toEqual(["hb", ""]);
	});

	it("prefers the first source, and fills its gaps from the next", () => {
		const incoming = { preview_images: ["a", "b"], preview_hashes: ["", "hb2"] };
		const stored = { preview_images: ["a", "b"], preview_hashes: ["ha", "hb"] };
		expect(alignHashes(["a", "b"], incoming, stored)).toEqual(["ha", "hb2"]);
	});
});
