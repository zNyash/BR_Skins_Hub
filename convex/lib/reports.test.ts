import { describe, expect, it } from "vitest";
import { reasonsFor } from "./reports";

describe("reasonsFor", () => {
	it("offers broken download only for skins", () => {
		expect(reasonsFor("skin")).toContain("broken_download");
		expect(reasonsFor("player")).toEqual(["wrong_info", "inappropriate", "duplicate", "other"]);
		expect(reasonsFor("device")).toEqual(["wrong_info", "inappropriate", "duplicate", "other"]);
	});
});
