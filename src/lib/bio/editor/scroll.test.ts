import { expect, it } from "vitest";
import { mapScroll } from "./scroll";

const ends = { from: 1000, to: 2000 };

it("follows the matching points, in between too", () => {
	const points = [
		{ from: 100, to: 500 },
		{ from: 300, to: 600 }
	];
	expect(mapScroll(100, points, ends)).toBe(500);
	expect(mapScroll(200, points, ends)).toBe(550);
	expect(mapScroll(300, points, ends)).toBe(600);
});

it("runs from the top to the first point and from the last point to the end", () => {
	const points = [{ from: 100, to: 500 }];
	expect(mapScroll(50, points, ends)).toBe(250);
	expect(mapScroll(550, points, ends)).toBe(1250);
	expect(mapScroll(1000, points, ends)).toBe(2000);
});

it("is the plain fraction without points, and clamps past the end", () => {
	expect(mapScroll(250, [], ends)).toBe(500);
	expect(mapScroll(5000, [], ends)).toBe(2000);
});

it("skips points that go backwards or past the end", () => {
	const points = [
		{ from: 100, to: 500 },
		{ from: 200, to: 400 },
		{ from: 300, to: 2500 }
	];
	expect(mapScroll(100, points, ends)).toBe(500);
	expect(mapScroll(550, points, ends)).toBe(1250);
});

it("returns 0 when either pane can't scroll", () => {
	expect(mapScroll(50, [{ from: 10, to: 10 }], { from: 0, to: 2000 })).toBe(0);
	expect(mapScroll(50, [], { from: 1000, to: 0 })).toBe(0);
});
