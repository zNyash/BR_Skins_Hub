import { describe, expect, it } from "vitest";
import { clampHue, parseHue } from "./hue";

describe("clampHue", () => {
	it.each([
		[-5, 0],
		[720, 360],
		[NaN, null],
		["120", null],
		[undefined, null]
	])("clampHue(%j) → %j", (input, expected) => {
		expect(clampHue(input)).toBe(expected);
	});
});

describe("parseHue", () => {
	it.each([
		["abc", null],
		[" 120 ", 120],
		["12.6", 13]
	])("parseHue(%j) → %j", (input, expected) => {
		expect(parseHue(input)).toBe(expected);
	});
});
