import { describe, expect, it } from "vitest";
import { parseTab } from "./editor-tab";

describe("parseTab", () => {
	it("accepts known tabs and defaults to profile", () => {
		expect(parseTab("links")).toBe("links");
		expect(parseTab("x")).toBe("profile");
		expect(parseTab(null)).toBe("profile");
	});
});
