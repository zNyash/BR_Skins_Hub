import { describe, expect, it } from "vitest";
import { pickHue } from "./hue";

describe("pickHue", () => {
	it("uses the profile's color on a profile page, whatever the viewer chose", () => {
		expect(pickHue(200, 150, true)).toBe(200);
		expect(pickHue(200, 150, false)).toBe(200);
	});

	it("uses the viewer's color elsewhere when they keep it on", () => {
		expect(pickHue(undefined, 150, true)).toBe(150);
	});

	it("uses the site default on a profile with no color, not the viewer's", () => {
		expect(pickHue(null, 150, true)).toBeNull();
	});

	it("falls back to the site default when the viewer turned it off", () => {
		expect(pickHue(undefined, 150, false)).toBeNull();
	});

	it("falls back to the site default with no color anywhere", () => {
		expect(pickHue(null, null, true)).toBeNull();
		expect(pickHue(undefined, undefined, true)).toBeNull();
	});

	it("never passes through a bad value", () => {
		expect(pickHue(NaN, 150, true)).toBeNull();
		expect(pickHue(undefined, 720, true)).toBe(360);
	});
});

describe("pickHue with a live preview", () => {
	it("shows the preview over everything", () => {
		expect(pickHue(200, 150, true, 40)).toBe(40);
	});

	it("ignores a missing or bad preview", () => {
		expect(pickHue(200, 150, true, null)).toBe(200);
		expect(pickHue(null, null, false, NaN)).toBeNull();
	});
});
