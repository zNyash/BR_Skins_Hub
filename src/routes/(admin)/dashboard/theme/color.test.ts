import { describe, expect, it } from "vitest";
import {
	clampRgb,
	fmtC,
	fmtH,
	fmtL,
	formatOklch,
	inSrgbGamut,
	oklchToHex,
	oklchToRgb,
	parseColor,
	rgbToOklch
} from "./color";

describe("parseColor", () => {
	it("parses hex red", () => {
		const c = parseColor("#ff0000")!;
		expect(c.l).toBeCloseTo(62.8, 1);
		expect(c.c).toBeCloseTo(0.2577, 3);
		expect(c.h).toBeCloseTo(29.23, 1);
		expect(c.alpha).toBe(1);
	});

	it("gives achromatic colors hue 0", () => {
		const c = parseColor("#fff")!;
		expect(c.l).toBeCloseTo(100, 1);
		expect(c.c).toBeLessThan(0.0001);
		expect(c.h).toBe(0);
	});

	it("reads alpha from 8-digit hex", () => {
		expect(parseColor("#88888880")!.alpha).toBeCloseTo(0.502, 3);
		expect(parseColor("#8888")!.alpha).toBeCloseTo(0.533, 3);
	});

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

	it("parses oklch", () => {
		expect(parseColor("oklch(75% 0.16 0)")).toEqual({ l: 75, c: 0.16, h: 0, alpha: 1 });
		const c = parseColor("oklch(0.75 0.16 0 / 0.6)")!;
		expect(c.l).toBeCloseTo(75, 5);
		expect(c.alpha).toBe(0.6);
	});

	it("clamps oklch lightness and chroma", () => {
		expect(parseColor("oklch(500% 0.1 0)")!.l).toBe(100);
		expect(parseColor("oklch(-5% 0.1 0)")!.l).toBe(0);
		expect(parseColor("oklch(75% -1 0)")!.c).toBe(0);
	});

	it("accepts whitespace and uppercase", () => {
		expect(parseColor("  #FF0000 ")).not.toBeNull();
		expect(parseColor(" RGB(255 0 0) ")).not.toBeNull();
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

	it("clamps rgb to 0-1", () => {
		expect(clampRgb([-0.2, 0.5, 1.3])).toEqual([0, 0.5, 1]);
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

	it("formats oklch strings", () => {
		expect(formatOklch(12, 0.013, "var(--hue)")).toBe("oklch(12% 0.013 var(--hue))");
		expect(formatOklch(0, 0, "0", 0.6)).toBe("oklch(0% 0 0 / 0.6)");
		expect(formatOklch(0, 0, "0", 1)).toBe("oklch(0% 0 0)");
	});
});

describe("oklchToHex", () => {
	it("round-trips a hex color", () => {
		expect(oklchToHex(parseColor("#e8f0a0")!)).toBe("#e8f0a0");
	});

	it("clamps an out-of-gamut color into sRGB", () => {
		expect(oklchToHex({ l: 75, c: 0.4, h: 0 })).toMatch(/^#[0-9a-f]{6}$/);
	});
});
