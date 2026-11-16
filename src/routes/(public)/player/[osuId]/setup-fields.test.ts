import { describe, expect, it } from "vitest";
import { draftFromCard } from "./setup-fields";

describe("draftFromCard", () => {
	it("starts an empty card with no drives", () => {
		expect(draftFromCard(undefined)).toEqual({ storage: [], filters: undefined });
	});

	it("copies drives and filters, so editing the draft leaves the saved card alone", () => {
		const saved = {
			model: "CTL-472",
			storage: [{ name: "SSD", kind: "nvme" as const }],
			filters: [{ path: "Smoothing", settings: [{ property: "latency", value: "2" }] }]
		};
		const draft = draftFromCard(saved);
		draft.storage![0].name = "HDD";
		draft.filters![0].settings.push({ property: "x", value: "y" });
		expect(saved.storage[0].name).toBe("SSD");
		expect(saved.filters[0].settings).toHaveLength(1);
		expect(draft.model).toBe("CTL-472");
	});
});
