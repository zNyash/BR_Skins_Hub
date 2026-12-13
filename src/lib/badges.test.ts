import { describe, expect, it } from "vitest";
import { BADGE_IDS } from "$convex/validators";
import { en } from "$lib/i18n/dict";
import { BADGES, sortedBadges, tierLabel, withBadge, withTier } from "./badges";

describe("badges", () => {
	it("every badge id has a look and a meaning", () => {
		for (const id of BADGE_IDS) {
			expect(en[BADGES[id].labelKey as keyof typeof en]).toBeTruthy();
			expect(en[BADGES[id].descriptionKey as keyof typeof en]).toBeTruthy();
		}
	});

	it("shows tiers as numerals from II up", () => {
		expect(tierLabel(undefined)).toBe("");
		expect(tierLabel(1)).toBe("");
		expect(tierLabel(3)).toBe("III");
		expect(tierLabel(12)).toBe("12");
	});

	it("sorts a player's badges in display order", () => {
		expect(
			sortedBadges([{ id: "supporter" }, { id: "maintainer", tier: 2 }]).map((b) => b.id)
		).toEqual(["maintainer", "supporter"]);
		expect(sortedBadges(undefined)).toEqual([]);
	});
});

describe("withBadge / withTier", () => {
	it("gives and takes badges, in display order", () => {
		const given = withBadge([{ id: "supporter" }], "maintainer", true);
		expect(given).toEqual([{ id: "maintainer" }, { id: "supporter" }]);
		expect(withBadge(given, "supporter", false)).toEqual([{ id: "maintainer" }]);
	});

	it("sets a tier, and drops it at 1 or empty", () => {
		const list = [{ id: "supporter" as const }];
		expect(withTier(list, "supporter", 3)).toEqual([{ id: "supporter", tier: 3 }]);
		expect(withTier(list, "supporter", 1)).toEqual([{ id: "supporter" }]);
		expect(withTier(list, "supporter", null)).toEqual([{ id: "supporter" }]);
		expect(withTier(list, "supporter", 99)).toEqual([{ id: "supporter", tier: 10 }]);
	});
});
