import { describe, expect, it } from "vitest";
import {
	fmtC,
	fmtH,
	fmtL,
	inSrgbGamut,
	oklchToHex,
	oklchToRgb,
	parseColor,
	rgbToOklch
} from "./color";

describe("parseColor", () => {
	it("parses rgb, rgba and hsl to the same red", () => {
		const red = parseColor("#ff0000")!;
		for (const input of [
			"rgb(255 0 0)",
			"rgb(255, 0, 0)",
			"rgba(255,0,0,0.5)",
			"hsl(0 100% 50%)"
		]) {
			const c = parseColor(input)!;
			expect(c.l).toBeCloseTo(red.l, 1);
			expect(c.c).toBeCloseTo(red.c, 3);
			expect(c.h).toBeCloseTo(red.h, 1);
		}
		expect(parseColor("rgba(255,0,0,0.5)")!.alpha).toBe(0.5);
	});

	it("rejects invalid input", () => {
		for (const bad of ["banana", "rgb(300 0 0", "#12", "", "oklch(75% 0.16)"]) {
			expect(parseColor(bad)).toBeNull();
		}
	});
});

describe("conversions", () => {
	it("round-trips oklch through rgb", () => {
		const o = rgbToOklch(oklchToRgb({ l: 62.8, c: 0.2577, h: 29.23 }));
		expect(o.l).toBeCloseTo(62.8, 1);
		expect(o.c).toBeCloseTo(0.2577, 3);
		expect(o.h).toBeCloseTo(29.23, 1);
	});

	it("detects the sRGB gamut", () => {
		expect(inSrgbGamut({ l: 75, c: 0.16, h: 0 })).toBe(true);
		expect(inSrgbGamut({ l: 75, c: 0.4, h: 0 })).toBe(false);
	});
});

describe("formatting", () => {
	it("rounds and drops trailing zeros", () => {
		expect(fmtL(12)).toBe("12%");
		expect(fmtL(16.12)).toBe("16.1%");
		expect(fmtC(0.0131)).toBe("0.013");
		expect(fmtC(0.16)).toBe("0.16");
		expect(fmtC(0)).toBe("0");
		expect(fmtH(144.6)).toBe("145");
	});
});

describe("oklchToHex", () => {
	it("clamps an out-of-gamut color into sRGB", () => {
		expect(oklchToHex({ l: 75, c: 0.4, h: 0 })).toMatch(/^#[0-9a-f]{6}$/);
	});
});
