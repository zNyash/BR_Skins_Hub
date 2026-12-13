import { describe, expect, it } from "vitest";
import { parseStored, topVisibleKey } from "./scroll-memory";

describe("topVisibleKey", () => {
	const rows = [
		{ key: "a", top: -300 },
		{ key: "b", top: -20 },
		{ key: "c", top: 150 }
	];

	it("picks the last line at or above the viewport's top", () => {
		expect(topVisibleKey(rows, 0)).toBe("b");
	});

	it("is null while every line is below the top", () => {
		expect(topVisibleKey([{ key: "a", top: 120 }], 0)).toBeNull();
	});

	it("is null with no lines", () => {
		expect(topVisibleKey([], 0)).toBeNull();
	});

	it("counts a line one pixel below the edge", () => {
		expect(topVisibleKey([{ key: "a", top: 1 }], 0)).toBe("a");
	});
});

describe("parseStored", () => {
	it("returns the key", () => {
		expect(parseStored("area.key")).toBe("area.key");
	});

	it("treats missing and empty as nothing", () => {
		expect([parseStored(null), parseStored("")]).toEqual([null, null]);
	});
});
