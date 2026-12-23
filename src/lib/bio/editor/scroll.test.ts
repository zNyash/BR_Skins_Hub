import { describe, expect, it } from "vitest";
import { DAMP_MS, dampTo, GLIDE_MS, glideAt, mapScroll, shouldGlide } from "./scroll";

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

describe("glideAt", () => {
	it("starts at the start and lands on the target", () => {
		expect(glideAt(100, 900, 0)).toBe(100);
		expect(glideAt(100, 900, GLIDE_MS)).toBe(900);
		expect(glideAt(100, 900, GLIDE_MS * 3)).toBe(900);
	});

	it("eases in and out: slow at both ends, fast in the middle", () => {
		const at = (f: number) => (glideAt(0, 1000, GLIDE_MS * f) - 0) / 1000;
		expect(at(0.1)).toBeLessThan(0.05);
		expect(at(0.9)).toBeGreaterThan(0.95);
		expect(at(0.6) - at(0.4)).toBeGreaterThan(0.3);
	});

	it("goes up as well as down", () => {
		expect(glideAt(900, 100, GLIDE_MS / 2)).toBeLessThan(900);
		expect(glideAt(900, 100, GLIDE_MS / 2)).toBeGreaterThan(100);
	});
});

it("glides only leaps of more than half the pane", () => {
	expect(shouldGlide(100, 400)).toBe(false);
	expect(shouldGlide(-250, 400)).toBe(true);
});

describe("dampTo", () => {
	it("closes about 63% of the gap every DAMP_MS, whatever the frame rate", () => {
		expect(dampTo(0, 1000, DAMP_MS)).toBeCloseTo(632, 0);
		let pos = 0;
		for (let i = 0; i < 4; i++) pos = dampTo(pos, 1000, DAMP_MS / 4);
		expect(pos).toBeCloseTo(632, 0);
	});

	it("lands exactly once it's under half a pixel away", () => {
		expect(dampTo(999.7, 1000, 1)).toBe(1000);
		expect(dampTo(500, 100, 1)).toBeLessThan(500);
	});
});
