import { describe, expect, it } from "vitest";
import { moveItem, moveVisible, slotAtPoint, type Rect } from "./sortable";

describe("moveItem", () => {
	it("moves an item forward", () => {
		expect(moveItem(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
	});
});

describe("slotAtPoint", () => {
	const slots: Rect[] = [
		{ left: 0, top: 0, width: 100, height: 50 },
		{ left: 110, top: 0, width: 100, height: 50 },
		{ left: 0, top: 60, width: 100, height: 50 },
		{ left: 110, top: 60, width: 100, height: 50 }
	];

	it("finds the slot containing the point", () => {
		expect(slotAtPoint(slots, 10, 10)).toBe(0);
		expect(slotAtPoint(slots, 150, 20)).toBe(1);
		expect(slotAtPoint(slots, 50, 100)).toBe(2);
		expect(slotAtPoint(slots, 209, 109)).toBe(3);
	});

	it("returns -1 in the gaps and outside, so the list doesn't change there", () => {
		expect(slotAtPoint(slots, 105, 20)).toBe(-1);
		expect(slotAtPoint(slots, 50, 55)).toBe(-1);
		expect(slotAtPoint(slots, 500, 500)).toBe(-1);
	});
});

describe("moveVisible", () => {
	it("moves within the full order when nothing is hidden", () => {
		const all = ["skins", "about", "setup"] as const;
		expect(moveVisible(all, all, 0, 2)).toEqual(["about", "setup", "skins"]);
	});

	it("keeps a hidden tab in place", () => {
		// setup is hidden from the bar, sitting between the two visible tabs
		expect(moveVisible(["skins", "setup", "about"], ["skins", "about"], 1, 0)).toEqual([
			"about",
			"setup",
			"skins"
		]);
	});
});
