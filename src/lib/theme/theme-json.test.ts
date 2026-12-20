import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { siteDefaultPlayerTheme } from "./default-theme";
import { playerThemeSchema } from "./theme-json";

describe("playerThemeSchema", () => {
	it("accepts the site default", () => {
		expect(v.safeParse(playerThemeSchema, siteDefaultPlayerTheme()).success).toBe(true);
	});

	it.each([
		["l above 100", { l: 101, c: 0.1, h: 0, follow: true }],
		["a negative c", { l: 50, c: -0.1, h: 0, follow: true }],
		["alpha above 1", { l: 50, c: 0.1, h: 0, alpha: 2, follow: true }],
		["no follow", { l: 50, c: 0.1, h: 0 }],
		["a NaN hue", { l: 50, c: 0.1, h: NaN, follow: true }]
	])("rejects a color with %s", (_, text) => {
		expect(v.safeParse(playerThemeSchema, { ...siteDefaultPlayerTheme(), text }).success).toBe(
			false
		);
	});

	it("rejects version 1", () => {
		expect(
			v.safeParse(playerThemeSchema, { ...siteDefaultPlayerTheme(), version: 1 }).success
		).toBe(false);
	});
});
