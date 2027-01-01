import { describe, expect, it } from "vitest";
import { PERMISSIONS, can, type Permission } from "./roles";

describe("can", () => {
	it("gives moderators the request queue and reports only", () => {
		expect(can("moderator", "requests.handle")).toBe(true);
		expect(can("moderator", "reports.review")).toBe(true);
		expect(can("moderator", "content.edit")).toBe(false);
		expect(can("moderator", "roadmap.view")).toBe(false);
	});

	it("gives admins content but not the Owner's powers", () => {
		expect(can("admin", "content.delete")).toBe(true);
		expect(can("admin", "requests.handle")).toBe(true);
		expect(can("admin", "badges.give")).toBe(false);
		expect(can("admin", "deleted.manage")).toBe(false);
	});

	it("gives the Owner everything and nobody anything", () => {
		for (const p of Object.keys(PERMISSIONS) as Permission[]) {
			expect(can("owner", p)).toBe(true);
			expect(can(null, p)).toBe(false);
		}
	});
});

describe("translations.edit", () => {
	it("is the Owner's, or any Translator's even without a role", () => {
		expect(can("owner", "translations.edit")).toBe(true);
		expect(can("admin", "translations.edit")).toBe(false);
		expect(can(null, "translations.edit", true)).toBe(true);
	});

	it("gives a Translator nothing else", () => {
		expect(can(null, "content.edit", true)).toBe(false);
		expect(can("admin", "translations.publish", true)).toBe(false);
	});
});
