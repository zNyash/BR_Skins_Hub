import { describe, expect, it } from "vitest";
import { inSrgbGamut } from "./color";
import { clampToGamut, colorFromCss, maxChroma, toExact, toFollow, withAbsolute } from "./picker";
import { colorAt } from "./resolve";

describe("maxChroma", () => {
	it("finds the sRGB edge", () => {
		const c = maxChroma(50, 265);
		expect(c).toBeGreaterThan(0.15);
		expect(inSrgbGamut({ l: 50, c, h: 265 })).toBe(true);
		expect(inSrgbGamut({ l: 50, c: c + 0.01, h: 265 })).toBe(false);
	});
});

describe("clampToGamut", () => {
	it("keeps lightness and hue", () => {
		const out = clampToGamut({ l: 70, c: 0.37, h: 145 });
		expect(out.l).toBe(70);
		expect(out.h).toBe(145);
		expect(inSrgbGamut(out)).toBe(true);
	});
});

describe("follow and exact", () => {
	it("keeps the look across the 0° wrap", () => {
		const exact = { l: 60, c: 0.1, h: 10, follow: false };
		const follow = toFollow(exact, 350);
		expect(follow).toEqual({ l: 60, c: 0.1, h: 20, follow: true });
		expect(toExact(follow, 350)).toEqual(exact);
		expect(colorAt(follow, 350)).toEqual(colorAt(exact, 350));
	});
});

describe("colorFromCss", () => {
	it("rejects CSS that isn't a color", () => {
		expect(colorFromCss("red;}body{}")).toBeNull();
		expect(colorFromCss("")).toBeNull();
	});

	it("keeps alpha from an 8-digit hex", () => {
		expect(colorFromCss("#ff000080")?.alpha).toBe(0.502);
	});
});

describe("withAbsolute", () => {
	it("keeps a following color following, as an offset", () => {
		const out = withAbsolute(
			{ l: 50, c: 0.1, h: 0, follow: true },
			{ l: 60, c: 0.1, h: 10, alpha: 1 },
			350
		);
		expect(out).toEqual({ l: 60, c: 0.1, h: 20, follow: true });
	});
});
