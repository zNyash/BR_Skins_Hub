import { describe, expect, it } from "vitest";
import { osuAvatar, parseOsuId } from "./osu";

describe("parseOsuId", () => {
	it("extracts the id from profile urls", () => {
		expect(parseOsuId("https://osu.ppy.sh/users/7562902")).toBe(7562902);
		expect(parseOsuId("https://osu.ppy.sh/users/7562902/osu")).toBe(7562902);
		expect(parseOsuId("osu.ppy.sh/u/7562902")).toBe(7562902);
		expect(parseOsuId("https://osu.ppy.sh/users/7562902?mode=taiko")).toBe(7562902);
	});

	it("returns null for anything else", () => {
		expect(parseOsuId("")).toBeNull();
		expect(parseOsuId("mrekk")).toBeNull();
		expect(parseOsuId("0")).toBeNull();
		expect(parseOsuId("-5")).toBeNull();
		expect(parseOsuId("12.5")).toBeNull();
		expect(parseOsuId("https://example.com/users/123")).toBeNull();
	});
});

describe("osuAvatar", () => {
	it("uses osu!'s versioned address when one is saved", () => {
		expect(osuAvatar(5, "https://a.ppy.sh/5?123.png")).toBe("https://a.ppy.sh/5?123.png");
	});

	it("falls back to the plain avatar address", () => {
		expect(osuAvatar(5)).toBe("https://a.ppy.sh/5");
		expect(osuAvatar(5, "javascript:x")).toBe("https://a.ppy.sh/5");
	});
});
