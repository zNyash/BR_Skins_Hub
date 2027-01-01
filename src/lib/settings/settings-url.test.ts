import { describe, expect, it } from "vitest";
import {
	availableSection,
	legacySettingsRedirect,
	openSection,
	settingsGroups,
	settingsUrl
} from "./settings-url";

const url = (search = "") => new URL(`http://x/player/1${search}`);

describe("openSection", () => {
	it("follows the shallow-routing state over the address bar", () => {
		expect(openSection({ settings: "links" }, url(), true)).toBe("links");
		expect(openSection({ settings: "appearance" }, url("?settings=links"), true)).toBe(
			"appearance"
		);
	});

	it("treats a null state as closed even when the address bar still has ?settings=", () => {
		expect(openSection({ settings: null }, url("?settings=links"), true)).toBeNull();
	});

	it("reads ?settings= when the state is empty (a reload)", () => {
		expect(openSection({}, url("?settings=appearance"), true)).toBe("appearance");
	});

	it("opens Sessions from the address bar", () => {
		expect(openSection({}, url("?settings=sessions"), true)).toBe("sessions");
	});

	it("falls back to the first section for an unknown value", () => {
		expect(openSection({}, url("?settings=nope"), true)).toBe("links");
	});

	it("is closed without a state or a param", () => {
		expect(openSection({}, url(), true)).toBeNull();
	});
});

describe("sections per person", () => {
	const ids = (hasPage: boolean) =>
		settingsGroups(hasPage).flatMap((g) => g.sections.map((s) => s.id));

	it("gives a player every section", () => {
		expect(ids(true)).toEqual(["links", "visibility", "colors", "appearance", "sessions"]);
	});

	it("gives someone without a page only what doesn't need one", () => {
		expect(ids(false)).toEqual(["appearance", "sessions"]);
	});

	it("opens the first available section for one that needs a page", () => {
		expect(openSection({}, url("?settings=links"), false)).toBe("appearance");
		expect(openSection({ settings: "colors" }, url(), false)).toBe("appearance");
		expect(availableSection("nope", true)).toBe("links");
		expect(availableSection(null, false)).toBe("appearance");
	});
});

describe("settingsUrl", () => {
	it("sets the section and keeps other params", () => {
		const next = settingsUrl(url("?q=x"), "visibility");
		expect(next.searchParams.get("settings")).toBe("visibility");
		expect(next.searchParams.get("q")).toBe("x");
	});

	it("deletes the param when closing", () => {
		const next = settingsUrl(url("?q=x&settings=links"), null);
		expect(next.searchParams.has("settings")).toBe(false);
		expect(next.searchParams.get("q")).toBe("x");
	});

	it("keeps another profile tab", () => {
		const next = settingsUrl(url("?tab=setup"), "links");
		expect(next.searchParams.get("tab")).toBe("setup");
	});

	it("drops tab=settings", () => {
		const next = settingsUrl(url("?tab=settings"), "links");
		expect(next.searchParams.has("tab")).toBe(false);
		expect(next.searchParams.get("settings")).toBe("links");
	});
});

describe("legacySettingsRedirect", () => {
	it("moves ?tab=settings to ?settings=links and keeps other params", () => {
		const next = legacySettingsRedirect(url("?tab=settings&q=x"));
		expect(next?.searchParams.has("tab")).toBe(false);
		expect(next?.searchParams.get("settings")).toBe("links");
		expect(next?.searchParams.get("q")).toBe("x");
	});

	it("returns null for other tabs", () => {
		expect(legacySettingsRedirect(url("?tab=skins"))).toBeNull();
	});
});
