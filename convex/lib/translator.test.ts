import { describe, expect, it } from "vitest";
import { hasTranslatorBadge } from "./translator";

describe("hasTranslatorBadge", () => {
	it("is false without a player", () => {
		expect(hasTranslatorBadge(null)).toBe(false);
	});

	it("is true for a live player with the badge", () => {
		expect(hasTranslatorBadge({ badges: [{ id: "translator" }] })).toBe(true);
	});

	it("is false when the player is soft-deleted", () => {
		expect(hasTranslatorBadge({ badges: [{ id: "translator" }], deleted_at: 1 })).toBe(false);
	});

	it("is false for other badges", () => {
		expect(hasTranslatorBadge({ badges: [{ id: "supporter" }] })).toBe(false);
		expect(hasTranslatorBadge({})).toBe(false);
	});
});
