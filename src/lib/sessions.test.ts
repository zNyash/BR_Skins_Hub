import { describe, expect, it } from "vitest";
import { english } from "$lib/i18n/english";
import { isHandheld, lastUsedLabel, sessionName, sessionPlace } from "./sessions";

describe("sessionName", () => {
	it("says the browser and the system, or whichever is known", () => {
		expect(sessionName({ browser: "Chrome", os: "Windows" }, english)).toBe("Chrome on Windows");
		expect(sessionName({ browser: "Chrome", os: null }, english)).toBe("Chrome");
		expect(sessionName({ browser: null, os: "Windows" }, english)).toBe("Windows");
		expect(sessionName({ browser: null, os: null }, english)).toBe("Unknown browser");
	});
});

describe("sessionPlace", () => {
	it("says the city and country, or whichever is known", () => {
		expect(sessionPlace({ city: "São Paulo", country: "BR" }, english)).toBe("São Paulo, BR");
		expect(sessionPlace({ city: null, country: "BR" }, english)).toBe("BR");
		expect(sessionPlace({ city: "Curitiba", country: null }, english)).toBe("Curitiba");
		expect(sessionPlace({ city: null, country: null }, english)).toBe("Unknown place");
	});
});

describe("lastUsedLabel", () => {
	// Local times, since the label goes by the visitor's calendar day.
	const now = new Date(2026, 11, 31, 0, 1).getTime();
	const label = (...at: [number, number, number, number, number]) =>
		lastUsedLabel(new Date(...at).getTime(), now, "en", english);

	it("is today on the same day", () => {
		expect(label(2026, 11, 31, 0, 0)).toBe("Used today");
	});

	it("is yesterday two minutes ago, across midnight", () => {
		expect(label(2026, 11, 30, 23, 59)).toBe("Used yesterday");
		expect(label(2026, 11, 30, 0, 0)).toBe("Used yesterday");
	});

	it("gives the date from two days back", () => {
		expect(label(2026, 11, 29, 23, 59)).toBe("Used Dec 29");
	});
});

describe("isHandheld", () => {
	it("is true for phones and tablets only", () => {
		expect(["Android", "iPhone", "iPad"].map(isHandheld)).toEqual([true, true, true]);
		expect(["Windows", "macOS", "Linux", null].map(isHandheld)).toEqual([
			false,
			false,
			false,
			false
		]);
	});
});
