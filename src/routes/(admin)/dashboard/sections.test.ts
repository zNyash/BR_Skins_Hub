import { describe, expect, it } from "vitest";
import { sectionAt, visibleSections } from "./sections";

const ids = (role: Parameters<typeof visibleSections>[0]) => visibleSections(role).map((s) => s.id);

describe("dashboard sections", () => {
	it("shows a moderator only Home", () => {
		expect(ids("moderator")).toEqual(["home"]);
	});

	it("shows an admin content and the roadmap, not the Owner's pages", () => {
		expect(ids("admin")).toEqual(["home", "players", "skins", "devices", "roadmap"]);
	});

	it("shows the Owner everything, Team and Deleted included", () => {
		expect(ids("owner")).toContain("team");
		expect(ids("owner")).toContain("deleted");
		expect(ids("owner")).toContain("theme");
	});

	it("finds the section of a nested path", () => {
		expect(sectionAt("/dashboard/players/abc")?.id).toBe("players");
		expect(sectionAt("/dashboard")?.id).toBe("home");
		expect(sectionAt("/dashboard/deleted")?.id).toBe("deleted");
	});
});
