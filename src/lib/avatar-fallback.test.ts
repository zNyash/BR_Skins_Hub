import { describe, expect, it } from "vitest";
import { fallbackHue, initials } from "./avatar-fallback";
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

describe("initials", () => {
	it("takes the first two letters of a one-word name", () => {
		expect(initials("nyash")).toBe("NY");
	});

	it("takes the first letter of the first two words", () => {
		expect(initials("Blue Dragon")).toBe("BD");
	});

	it("skips anything that isn't a letter", () => {
		expect(initials("-Hirata")).toBe("HI");
		expect(initials("2012 messi")).toBe("ME");
		expect(initials("0palotic")).toBe("PA");
		expect(initials("the_one")).toBe("TO");
	});

	it("is null when there are no letters", () => {
		expect(initials("")).toBeNull();
		expect(initials(null)).toBeNull();
		expect(initials("1080")).toBeNull();
	});
});
