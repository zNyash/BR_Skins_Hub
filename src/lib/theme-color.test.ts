import { describe, expect, it } from "vitest";
import { ogPalette, themeColor } from "./theme-color";

const HEX = /^#[0-9a-f]{6}$/;

describe("themeColor", () => {
	it("is the accent at the hue, the site hue for null", () => {
		expect(themeColor(280)).toMatch(HEX);
		expect(themeColor(null)).toBe(themeColor(0));
		expect(themeColor(280)).not.toBe(themeColor(0));
		expect(ogPalette(280).accent).toBe(themeColor(280));
	});
});

describe("ogPalette", () => {
	it("goes from a dark crust to light text, all hex", () => {
		const p = ogPalette(null);
		expect(Object.values(p).every((v) => HEX.test(v))).toBe(true);
		const lum = (hex: string) =>
			parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
		expect(lum(p.crust)).toBeLessThan(lum(p.layer1));
		expect(lum(p.layer1)).toBeLessThan(lum(p.text));
	});
});
