import { describe, expect, it } from "vitest";
import { hasTranslatorBadge } from "./translator";

describe("hasTranslatorBadge", () => {
	it("is false when the player is soft-deleted", () => {
		expect(hasTranslatorBadge({ badges: [{ id: "translator" }], deleted_at: 1 })).toBe(false);
	});
});
