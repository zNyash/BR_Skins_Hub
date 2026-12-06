import { describe, expect, it } from "vitest";
import { bezierY, sampleSeries } from "./bezier";
import { LAYER_NAMES, RADIUS_STEPS, type Bezier } from "./model";

describe("bezierY", () => {
	it("is the identity for a linear curve", () => {
		expect(bezierY([0, 0, 1, 1], 0.25)).toBeCloseTo(0.25, 4);
	});

	it("matches a known ease-out value", () => {
		expect(bezierY([0.16, 1, 0.3, 1], 0.5)).toBeCloseTo(0.9718, 3);
	});

	it("hits the endpoints for any curve", () => {
		const curves: Bezier[] = [
			[0, 0, 1, 1],
			[0.16, 1, 0.3, 1],
			[0.2, -0.6, 0.8, 1.6]
		];
		for (const c of curves) {
			expect(bezierY(c, 0)).toBe(0);
			expect(bezierY(c, 1)).toBe(1);
		}
	});
});

describe("sampleSeries", () => {
	it("samples layer lightness", () => {
		const series = { from: 12, to: 44, curve: [0, 0.05, 0.3, 0.15] as Bezier, round: 1, pins: {} };
		expect(sampleSeries(series, LAYER_NAMES, [0, 100])).toEqual({
			crust: 12,
			surface: 17,
			"layer-1": 21,
			"layer-2": 26,
			"layer-3": 32,
			"layer-4": 38,
			"layer-5": 44
		});
	});

	it("samples radius steps", () => {
		const series = { from: 2, to: 8, curve: [0.1, 0, 0.4, 0] as Bezier, round: 1, pins: {} };
		expect(sampleSeries(series, RADIUS_STEPS, [0, 64])).toEqual({
			xs: 2,
			sm: 2,
			md: 4,
			lg: 6,
			xl: 8
		});
	});

	it("lets a pin win without moving the other steps", () => {
		const base = { from: 2, to: 8, curve: [0.1, 0, 0.4, 0] as Bezier, round: 1 };
		const pinned = sampleSeries({ ...base, pins: { md: 5 } }, RADIUS_STEPS, [0, 64]);
		expect(pinned).toEqual({ xs: 2, sm: 2, md: 5, lg: 6, xl: 8 });
	});

	it("clamps pins to the range", () => {
		const radius = { from: 2, to: 8, curve: [0.1, 0, 0.4, 0] as Bezier, round: 1 };
		expect(sampleSeries({ ...radius, pins: { md: -4 } }, RADIUS_STEPS, [0, 64]).md).toBe(0);
		const l = { from: 12, to: 44, curve: [0, 0, 1, 1] as Bezier, round: 1 };
		expect(sampleSeries({ ...l, pins: { crust: 150 } }, LAYER_NAMES, [0, 100]).crust).toBe(100);
	});

	it("rounds without float noise", () => {
		const series = { from: 0, to: 100, curve: [0, 0, 1, 1] as Bezier, round: 0.1, pins: {} };
		const values = Object.values(sampleSeries(series, ["a", "b", "c"], [0, 100]));
		for (const v of values) expect(v).toBe(Number(v.toFixed(1)));
		const one = sampleSeries({ ...series, from: 21.4, to: 21.4 }, ["a", "b"], [0, 100]);
		expect(one.a).toBe(21.4);
	});

	it("keeps overshooting curves inside the range", () => {
		const series = { from: 0, to: 100, curve: [0.2, -0.6, 0.8, 1.6] as Bezier, round: 1, pins: {} };
		const names = Array.from({ length: 21 }, (_, i) => `s${i}`);
		for (const v of Object.values(sampleSeries(series, names, [0, 100]))) {
			expect(v).toBeGreaterThanOrEqual(0);
			expect(v).toBeLessThanOrEqual(100);
		}
	});

	it("never goes below 0 for a radius that starts at 0", () => {
		const series = { from: 0, to: 8, curve: [0.2, -0.6, 0.8, 0.5] as Bezier, round: 1, pins: {} };
		for (const v of Object.values(sampleSeries(series, RADIUS_STEPS, [0, 64]))) {
			expect(v).toBeGreaterThanOrEqual(0);
		}
	});
});
