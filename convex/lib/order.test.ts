import { describe, expect, it } from "vitest";
import { isSameSet, sortPlayerSkins } from "./order";

const entry = (id: string, created: number, position?: number) => ({
	id,
	position,
	skin: { _creationTime: created }
});
const ids = (list: { id: string }[]) => list.map((x) => x.id);

describe("sortPlayerSkins", () => {
	it("mixes positioned and unpositioned", () => {
		const sorted = sortPlayerSkins([
			entry("old", 1),
			entry("new", 9),
			entry("p1", 5, -1),
			entry("p0", 2, 0)
		]);
		expect(ids(sorted)).toEqual(["p1", "p0", "new", "old"]);
	});
});

describe("isSameSet", () => {
	it("rejects a missing, extra or repeated id", () => {
		expect(isSameSet(["a", "b"], ["a"])).toBe(false);
		expect(isSameSet(["a", "b"], ["a", "b", "c"])).toBe(false);
		expect(isSameSet(["a", "b"], ["a", "a"])).toBe(false);
		expect(isSameSet(["a", "b"], ["a", "c"])).toBe(false);
	});
});
