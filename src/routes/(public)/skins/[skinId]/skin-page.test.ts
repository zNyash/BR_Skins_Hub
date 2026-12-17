import { describe, expect, it } from "vitest";
import { authorChips, bannerImage, faces } from "./skin-page";

describe("authorChips", () => {
	it("keeps the names and drops the separators", () => {
		expect(
			authorChips([
				{ text: "[Garin]", osu_id: 1 },
				{ text: ", " },
				{ text: "Aristia" },
				{ text: " & " },
				{ text: "Various" }
			])
		).toEqual([{ text: "[Garin]", osu_id: 1 }, { text: "Aristia" }, { text: "Various" }]);
	});

	it("keeps a single name, trimmed", () => {
		expect(authorChips([{ text: " Nyash ", osu_id: 2 }])).toEqual([{ text: "Nyash", osu_id: 2 }]);
	});
});

describe("faces", () => {
	it("shows 12 faces and counts the rest", () => {
		const p = Array.from({ length: 20 }, (_, i) => i);
		expect(faces(p, false)).toEqual({ shown: p.slice(0, 12), more: 8 });
		expect(faces(p, true)).toEqual({ shown: p, more: 0 });
		expect(faces(p.slice(0, 12), false)).toEqual({ shown: p.slice(0, 12), more: 0 });
	});
});

describe("bannerImage", () => {
	it("uses the first image, none without images", () => {
		expect(bannerImage(["a", "b"])).toBe(0);
		expect(bannerImage([])).toBeNull();
	});
});
