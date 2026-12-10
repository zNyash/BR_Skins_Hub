import { describe, expect, it } from "vitest";
import { edgeDirection, findTarget, type ListGeometry } from "./target";

const rect = (top: number, height: number, left = 0, width = 200) => ({ left, top, width, height });

// One column at x 0–200: items of heights 40, 120, 40 with 4px gaps.
const column: ListGeometry = {
	id: "A",
	rect: rect(0, 400),
	items: [
		{ id: "a", rect: rect(0, 40) },
		{ id: "b", rect: rect(44, 120) },
		{ id: "c", rect: rect(168, 40) }
	]
};
const empty: ListGeometry = { id: "B", rect: rect(0, 400, 300), items: [] };
const lists = [column, empty];
const nestAll = () => true;

describe("findTarget", () => {
	it("returns null outside every list", () => {
		expect(findTarget(lists, 250, 100, "x")).toBeNull();
	});

	it("between: index from item midpoints, items of different heights", () => {
		const at = (y: number) => findTarget(lists, 100, y, "x");
		expect(at(30)).toEqual({ kind: "between", list: "A", index: 1 });
		expect(at(100)).toEqual({ kind: "between", list: "A", index: 1 });
		expect(at(160)).toEqual({ kind: "between", list: "A", index: 2 });
		expect(at(300)).toEqual({ kind: "between", list: "A", index: 3 });
	});

	it("between in an empty list → index 0", () => {
		expect(findTarget(lists, 350, 100, "x")).toEqual({ kind: "between", list: "B", index: 0 });
	});

	it("onto: middle half of an item when canNest allows", () => {
		expect(findTarget(lists, 100, 104, "x", nestAll)).toEqual({
			kind: "onto",
			list: "A",
			index: 1,
			item: "b"
		});
		expect(findTarget(lists, 100, 50, "x", nestAll)).toEqual({
			kind: "between",
			list: "A",
			index: 1
		});
	});

	it("onto refused by canNest falls back to between", () => {
		const target = findTarget(lists, 100, 104, "x", (_d, t) => t !== "b");
		expect(target).toEqual({ kind: "between", list: "A", index: 1 });
	});

	it("never targets the dragged item itself", () => {
		// "b" is dragged and the pointer sits in its middle: it stays at its own index.
		expect(findTarget(lists, 100, 104, "b", nestAll)).toEqual({
			kind: "between",
			list: "A",
			index: 1
		});
	});

	it("ignores the dragged item when counting, so its slot doesn't shift the index", () => {
		// "a" is dragged; the pointer is below b's midpoint: a lands after b, at index 1 among [b, c].
		expect(findTarget(lists, 100, 160, "a")).toEqual({ kind: "between", list: "A", index: 1 });
	});
});

describe("findTarget with nested and scrolled lists", () => {
	it("prefers the innermost list when lists nest", () => {
		const outer: ListGeometry = { id: "outer", rect: rect(0, 400), items: [] };
		const inner: ListGeometry = { id: "inner", rect: rect(100, 100, 20, 160), items: [] };
		expect(findTarget([outer, inner], 50, 150, "x")).toEqual({
			kind: "between",
			list: "inner",
			index: 0
		});
	});

	it("skips the part of a list scrolled out of its column", () => {
		// The list is 400px tall, but its column only shows y 100–200.
		const scrolled: ListGeometry = { ...column, clip: rect(100, 100) };
		expect(findTarget([scrolled], 100, 30, "x")).toBeNull();
		expect(findTarget([scrolled], 100, 160, "x")).toEqual({
			kind: "between",
			list: "A",
			index: 2
		});
	});
});

describe("edgeDirection", () => {
	it("is -1 near the left edge, 1 near the right edge, 0 in between", () => {
		expect(edgeDirection(10, 400, 24)).toBe(-1);
		expect(edgeDirection(390, 400, 24)).toBe(1);
		expect(edgeDirection(200, 400, 24)).toBe(0);
	});
});
