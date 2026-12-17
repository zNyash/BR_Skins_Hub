import { describe, expect, it } from "vitest";
import { fallbackHue, initial } from "./avatar-fallback";
import { SITE_HUE } from "./theme-color";

describe("fallbackHue", () => {
	it("uses the player's own hue when they have one", () => {
		expect(fallbackHue(200)).toBe(200);
	});

	it("uses the site's default hue for a player without one", () => {
		expect(fallbackHue(null)).toBe(SITE_HUE);
		expect(fallbackHue(undefined)).toBe(SITE_HUE);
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
