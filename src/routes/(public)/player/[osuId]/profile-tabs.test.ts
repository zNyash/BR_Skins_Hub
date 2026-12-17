import { moveVisible } from "@brskins/ui/sortable";
import { describe, expect, it } from "vitest";
import { profileTabs, resolveTabs } from "./profile-tabs";

describe("resolveTabs", () => {
	it("drops duplicates and unknown values, appends missing tabs in default order", () => {
		expect(resolveTabs(["about", "about", "nope"])).toEqual(["about", "skins", "setup"]);
	});
});

describe("profileTabs", () => {
	const order = ["about", "skins", "setup"] as const;
	const content = { skins: true, about: false, setup: false };
	const tabs = (isOwner: boolean, showAll = false) =>
		profileTabs({ order, content, isOwner, showAll });

	it("shows only tabs with content to visitors", () => {
		expect(tabs(false).visible).toEqual(["skins"]);
	});

	it("opens the requested tab when it's shown, else the first", () => {
		expect(tabs(true, true).pick("setup")).toBe("setup");
		expect(tabs(false).pick("about")).toBe("skins");
		expect(tabs(false).pick(null)).toBe("skins");
	});

	it("opens settings for the owner only", () => {
		expect(tabs(true).pick("settings")).toBe("settings");
		expect(tabs(false).pick("settings")).toBe("skins");
		expect(tabs(true).visible).not.toContain("settings");
	});
});

describe("moveVisible", () => {
	it("moves within the full order when nothing is hidden", () => {
		const all = ["skins", "about", "setup"] as const;
		expect(moveVisible(all, all, 0, 2)).toEqual(["about", "setup", "skins"]);
	});

	it("keeps a hidden tab in place", () => {
		// setup is hidden from the bar, sitting between the two visible tabs
		expect(moveVisible(["skins", "setup", "about"], ["skins", "about"], 1, 0)).toEqual([
			"about",
			"setup",
			"skins"
		]);
	});
});
