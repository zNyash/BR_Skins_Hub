import { describe, expect, it } from "vitest";
import { sectionAt, visibleSections } from "./sections";

const ids = (role: Parameters<typeof visibleSections>[0], translator = false) =>
	visibleSections(role, translator).map((s) => s.id);

describe("dashboard sections", () => {
	it("shows a moderator Home and Requests", () => {
		expect(ids("moderator")).toEqual(["home", "requests"]);
	});

	it("shows an admin content, Requests after Skins and the roadmap, not the Owner's pages", () => {
		expect(ids("admin")).toEqual(["home", "players", "skins", "requests", "devices", "roadmap"]);
	});

	it("shows the Owner everything, Team and Deleted included", () => {
		expect(ids("owner")).toContain("team");
		expect(ids("owner")).toContain("deleted");
		expect(ids("owner")).toContain("theme");
	});

	it("shows a Translator with no role only Translations", () => {
		expect(ids(null, true)).toEqual(["translations"]);
	});

	it("shows nothing to someone with no role and no badge", () => {
		expect(ids(null)).toEqual([]);
	});

	it("finds the section of a nested path", () => {
		expect(sectionAt("/dashboard/players/abc")?.id).toBe("players");
		expect(sectionAt("/dashboard")?.id).toBe("home");
		expect(sectionAt("/dashboard/deleted")?.id).toBe("deleted");
		expect(sectionAt("/dashboard/requests/abc")?.id).toBe("requests");
	});
});
