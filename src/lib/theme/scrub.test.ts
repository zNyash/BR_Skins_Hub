import { describe, expect, it } from "vitest";
import { fitRange, nudge, scrub, type ScrubRange } from "./scrub";

const none = { shiftKey: false, altKey: false };
const shift = { shiftKey: true, altKey: false };
const alt = { shiftKey: false, altKey: true };

describe("nudge", () => {
	const l: ScrubRange = { min: 0, max: 100, step: 1, fine: 0.1 };

	it("steps by the step, 10× with Shift, the fine step with Alt", () => {
		expect(nudge(50, 1, l, none)).toBe(51);
		expect(nudge(50, -1, l, shift)).toBe(40);
		expect(nudge(50.2, 1, l, alt)).toBe(50.3);
	});

	it("ignores Alt without a fine step", () => {
		expect(nudge(5, 1, { min: 0, max: 10, step: 1 }, alt)).toBe(6);
	});

	it("clamps at the edges and wraps hues", () => {
		expect(nudge(99, 1, l, shift)).toBe(100);
		expect(nudge(355, 1, { min: 0, max: 360, step: 1, wrap: true }, shift)).toBe(5);
		expect(nudge(175, 1, { min: -180, max: 180, step: 1, wrap: true }, shift)).toBe(-175);
	});

	it("rounds away float noise to the step's decimals", () => {
		expect(nudge(0.1, 1, { min: 0, max: 0.4, step: 0.001 }, none)).toBe(0.101);
		expect(fitRange(0.1 + 0.2, { min: 0, max: 1, step: 0.01 })).toBe(0.3);
	});
});

describe("scrub", () => {
	const r: ScrubRange = { min: 0, max: 100, step: 1, pxPerStep: 2 };

	it("moves one step per pxPerStep and keeps the leftover px", () => {
		const a = scrub({ value: 10, rest: 0 }, 5, r, none);
		expect(a).toEqual({ value: 12, rest: 1 });
		expect(scrub(a, 1, r, none)).toEqual({ value: 13, rest: 0 });
	});

	it("goes down when dragged left, and Shift speeds it up", () => {
		expect(scrub({ value: 10, rest: 0 }, -4, r, none).value).toBe(8);
		expect(scrub({ value: 10, rest: 0 }, 4, r, shift).value).toBe(30);
	});

	it("stays at the edge past it, and turns back right away", () => {
		const past = scrub({ value: 99, rest: 0 }, 40, r, none);
		expect(past.value).toBe(100);
		expect(scrub(past, -2, r, none).value).toBe(99);
	});
});
