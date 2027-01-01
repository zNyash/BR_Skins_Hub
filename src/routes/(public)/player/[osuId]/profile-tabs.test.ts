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
	const tabs = (showAll = false) => profileTabs({ order, content, showAll });

	it("shows only tabs with content to visitors", () => {
		expect(tabs().visible).toEqual(["skins"]);
	});

	it("opens the requested tab when it's shown, else the first", () => {
		expect(tabs(true).pick("setup")).toBe("setup");
		expect(tabs().pick("about")).toBe("skins");
		expect(tabs().pick(null)).toBe("skins");
	});

	it("has no settings tab: a request for it opens the first tab", () => {
		expect(tabs(true).visible).not.toContain("settings");
		expect(tabs().pick("settings")).toBe("skins");
	});
});
