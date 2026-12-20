import { describe, expect, it } from "vitest";
import type { PlayerTheme } from "$lib/theme/v1/model";
import {
	afterThemeSaved,
	appearanceChanged,
	appearanceRequests,
	hasManualColors,
	type Appearance
} from "./appearance";
import { siteDefaultTheme } from "../theme-editor.svelte";

const base: Appearance = { hue: 200, chroma: 1, copyable: false, removed: false };
const theme = { name: "x" } as unknown as PlayerTheme;

describe("appearanceRequests", () => {
	it("patches only the hue when no theme", () => {
		expect(appearanceRequests({ ...base, hue: 10 }, base, null)).toEqual([
			{ url: "/api/me/profile", method: "PATCH", body: { hue: 10 } }
		]);
	});

	it("patches only chroma with a theme", () => {
		expect(appearanceRequests({ ...base, chroma: 1.5 }, base, theme)).toEqual([
			{ url: "/api/me/profile", method: "PATCH", body: { chroma_scale: 1.5 } }
		]);
	});

	it("deletes the theme, then patches only if hue or chroma changed", () => {
		const removed = { ...base, removed: true };
		expect(appearanceRequests(removed, base, theme)).toEqual([
			{ url: "/api/me/theme", method: "DELETE" }
		]);
		expect(appearanceRequests({ ...removed, hue: null }, base, theme)).toEqual([
			{ url: "/api/me/theme", method: "DELETE" },
			{ url: "/api/me/profile", method: "PATCH", body: { hue: null } }
		]);
	});

	it("puts the theme when copyable changed", () => {
		expect(appearanceRequests({ ...base, copyable: true, hue: 30 }, base, theme)).toEqual([
			{
				url: "/api/me/theme",
				method: "PUT",
				body: { theme: JSON.stringify(theme), hue: 30, copyable: true, chroma_scale: 1 }
			}
		]);
	});

	it("sends nothing when nothing changed", () => {
		expect(appearanceRequests(base, base, theme)).toEqual([]);
	});
});

describe("appearanceChanged", () => {
	it("counts copyable and removed only with a theme", () => {
		expect(appearanceChanged({ ...base, copyable: true }, base, false)).toBe(false);
		expect(appearanceChanged({ ...base, removed: true }, base, false)).toBe(false);
		expect(appearanceChanged({ ...base, copyable: true }, base, true)).toBe(true);
		expect(appearanceChanged({ ...base, removed: true }, base, true)).toBe(true);
		expect(appearanceChanged({ ...base, hue: 5 }, base, false)).toBe(true);
	});
});

describe("afterThemeSaved", () => {
	it("takes the saved hue and intensity and drops a pending removal", () => {
		const saved: Appearance = { hue: 200, chroma: 1, copyable: false, removed: false };
		expect(afterThemeSaved({ ...base, removed: true, hue: 10 }, saved)).toEqual(saved);
	});

	it("keeps a pending copyable switch", () => {
		const saved: Appearance = { hue: 50, chroma: 1.5, copyable: false, removed: false };
		const draft: Appearance = { hue: 10, chroma: 0.5, copyable: true, removed: true };
		expect(afterThemeSaved(draft, saved)).toEqual({ ...saved, copyable: true });
	});
});

describe("hasManualColors", () => {
	it("is false for the site default and true once a layer or the text is hand-picked", () => {
		expect(hasManualColors(siteDefaultTheme())).toBe(false);
		const layer = siteDefaultTheme();
		layer.layers.overrides["layer-2"] = { kind: "manual", css: "#000" };
		expect(hasManualColors(layer)).toBe(true);
		const text = siteDefaultTheme();
		text.textMuted = { kind: "manual", css: "#ccc" };
		expect(hasManualColors(text)).toBe(true);
	});
});
