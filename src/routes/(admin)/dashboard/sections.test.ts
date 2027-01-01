import { describe, expect, it } from "vitest";
import type { Role } from "$convex/lib/roles";
import { groupOf, navTree, phoneTabs, visibleSections } from "./sections";

const ids = (role: Parameters<typeof visibleSections>[0], translator = false) =>
	visibleSections(role, translator).map((s) => s.id);

describe("dashboard sections", () => {
	it("shows an admin content, Requests after Skins and the roadmap, not the Owner's pages", () => {
		expect(ids("admin")).toEqual([
			"home",
			"players",
			"skins",
			"requests",
			"reports",
			"setups",
			"devices",
			"roadmap",
			"activity",
			"docs"
		]);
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

	const tree = (role: Role | null, translator = false) =>
		navTree(role, translator).map((e) =>
			e.kind === "link" ? e.section.id : `${e.group.id}:${e.sections.map((s) => s.id).join(",")}`
		);

	it("gives the Owner Home, four groups, Requests first, and Docs last", () => {
		expect(tree("owner")).toEqual([
			"home",
			"requests:requests,reports,setups",
			"content:players,skins,devices",
			"project:roadmap,translations,theme",
			"manage:activity,team,deleted",
			"docs"
		]);
	});

	it("turns a group with one visible section into a plain link", () => {
		expect(tree("admin")).toEqual([
			"home",
			"requests:requests,reports,setups",
			"content:players,skins,devices",
			"roadmap",
			"activity",
			"docs"
		]);
	});

	it("gives a Moderator Home and the Requests group", () => {
		expect(tree("moderator")).toEqual(["home", "requests:requests,reports,setups", "docs"]);
	});

	it("gives a Translator with no role only Translations", () => {
		expect(tree(null, true)).toEqual(["translations"]);
	});

	it("finds the group of a page, nested paths included", () => {
		expect(groupOf("/dashboard/skins")).toBe("content");
		expect(groupOf("/dashboard/players/abc")).toBe("content");
		expect(groupOf("/dashboard/team")).toBe("manage");
		expect(groupOf("/dashboard")).toBeNull();
		expect(groupOf("/dashboard/requests/abc")).toBe("requests");
		expect(groupOf("/dashboard/reports")).toBe("requests");
		expect(groupOf("/dashboard/setups")).toBe("requests");
	});

	it("builds the phone bar from the role", () => {
		const ids = (r: Role | null, tr = false) => phoneTabs(r, tr).map((s) => s.id);
		expect(ids("owner")).toEqual(["players", "skins", "home", "requests"]);
		expect(ids("admin")).toEqual(["players", "skins", "home", "requests"]);
		expect(ids("moderator")).toEqual(["requests", "home"]);
		expect(ids(null, true)).toEqual(["translations"]);
	});
});
