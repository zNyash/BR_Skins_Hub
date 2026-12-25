import { describe, expect, it } from "vitest";
import { authorChips, bannerImage, faces, galleryFold, moreFromPlayers } from "./skin-page";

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

describe("moreFromPlayers", () => {
	const use = (id: string, hidden = false) => ({ _id: id, hidden });
	const skin = (
		id: string,
		players: { _id: string; hidden: boolean }[],
		downloads = 0,
		name = id
	) => ({
		_id: id,
		name,
		download_count: downloads,
		players
	});
	const ids = (skins: { _id: string }[]) => skins.map((s) => s._id);

	it("ranks by shared players, then downloads, then name", () => {
		const skins = [
			skin("s0", [use("p1"), use("p2")]),
			skin("s1", [use("p1")], 5, "C"),
			skin("s2", [use("p1"), use("p2")], 0),
			skin("s3", [use("p2")], 5, "A"),
			skin("s4", [use("p2")], 5, "B"),
			skin("s5", [use("p1")], 1, "A")
		];
		expect(ids(moreFromPlayers("s0", skins))).toEqual(["s2", "s3", "s4", "s1", "s5"]);
	});

	it("leaves out this skin, skins nobody shares and hidden relations", () => {
		const skins = [
			skin("s0", [use("p1", true), use("p2")]),
			skin("s1", [use("p1")]),
			skin("s2", [use("p2", true)]),
			skin("s3", [use("p3")]),
			skin("s4", [use("p2")])
		];
		expect(ids(moreFromPlayers("s0", skins))).toEqual(["s4"]);
	});

	it("stops at 6", () => {
		const skins = [
			skin("s0", [use("p1")]),
			...Array.from({ length: 8 }, (_, i) => skin(`o${i}`, [use("p1")]))
		];
		expect(moreFromPlayers("s0", skins)).toHaveLength(6);
	});

	it("is empty when the skin isn't in the list", () => {
		expect(moreFromPlayers("missing", [skin("s1", [use("p1")])])).toEqual([]);
	});
});

describe("galleryFold", () => {
	it("never has more columns than tiles, and folds the rest into +N", () => {
		expect(galleryFold(3, 4)).toEqual({ columns: 3, more: 0 });
		expect(galleryFold(4, 4)).toEqual({ columns: 4, more: 0 });
		expect(galleryFold(8, 4)).toEqual({ columns: 4, more: 5 });
		expect(galleryFold(1, 2)).toEqual({ columns: 1, more: 0 });
	});
});
