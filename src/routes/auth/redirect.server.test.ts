import { describe, expect, it } from "vitest";
import { safeRedirectTarget } from "./redirect.server";

const site = "https://brskins.com";

describe("safeRedirectTarget", () => {
	it("rejects lookalike domains that start with the site url", () => {
		expect(safeRedirectTarget("https://brskins.com.evil.com/x", site)).toBe("/");
	});

	it("rejects protocol-relative urls", () => {
		expect(safeRedirectTarget("//evil.com", site)).toBe("/");
	});

	it("rejects other schemes", () => {
		expect(safeRedirectTarget("javascript:alert(1)", site)).toBe("/");
	});
});
