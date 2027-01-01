import { describe, expect, it } from "vitest";
import { lookPreview } from "$lib/look-preview.svelte";
import { siteDefaultPlayerTheme } from "$lib/theme/default-theme";
import {
	closeThemeEditor,
	editTheme,
	isDirty,
	openThemeEditor,
	themeEditor,
	undoTheme
} from "./theme-editor.svelte";

const target = { player_id: "p1", osu_id: 1, hue: 120, staff: false };

describe("theme editor state", () => {
	it("opening without a saved theme seeds the site default with the player's hue", () => {
		openThemeEditor(target, null, 1);
		expect(themeEditor.draft).toEqual({ theme: siteDefaultPlayerTheme(), hue: 120 });
		expect(themeEditor.draft?.theme).not.toHaveProperty("radius");
		closeThemeEditor();
	});

	it("is dirty after a change, and clean again once it's undone", () => {
		openThemeEditor(target, null, 1);
		expect(isDirty()).toBe(false);
		editTheme({ draft: { ...themeEditor.draft!, hue: 200 }, chroma: 1 });
		expect(isDirty()).toBe(true);
		undoTheme();
		expect(themeEditor.draft?.hue).toBe(120);
		expect(isDirty()).toBe(false);
		closeThemeEditor();
	});

	it("a hue and intensity picked in the settings window carry in without counting as a change", () => {
		lookPreview.value = { hue: 300, chroma: 0.3, theme: null };
		openThemeEditor(target, null, 1);
		expect(themeEditor.draft?.hue).toBe(300);
		expect(themeEditor.chroma).toBe(0.3);
		expect(isDirty()).toBe(false);
		closeThemeEditor();
	});
});
