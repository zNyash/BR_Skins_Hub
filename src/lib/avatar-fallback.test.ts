import { describe, expect, it } from "vitest";
import { fallbackHue, initial } from "./avatar-fallback";

describe("fallbackHue", () => {
	it("uses the player's own hue when they have one", () => {
		expect(fallbackHue(5, 200)).toBe(200);
	});

	it("derives a stable hue from the osu! id otherwise", () => {
		expect(fallbackHue(5, null)).toBe(Math.round((5 * 137.508) % 360));
		expect(fallbackHue(5)).toBe(fallbackHue(5, undefined));
	});
});

describe("initial", () => {
	it("is the first letter, uppercased", () => {
		expect(initial("nyash")).toBe("N");
	});

	it("is null with no name", () => {
		expect(initial("")).toBeNull();
		expect(initial(null)).toBeNull();
		expect(initial("   ")).toBeNull();
	});
});
