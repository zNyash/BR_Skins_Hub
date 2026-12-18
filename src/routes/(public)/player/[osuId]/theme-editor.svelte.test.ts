import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "$lib/theme/default-theme";
import { closeThemeEditor, isDirty, openThemeEditor, themeEditor } from "./theme-editor.svelte";

const target = { player_id: "p1", osu_id: 1, hue: 120, staff: false };

describe("theme editor state", () => {
	it("opening without a saved theme seeds the site default with the player's hue", () => {
		openThemeEditor(target, null, false);
		const { radius, motion, ...colors } = DEFAULT_THEME;
		void radius;
		void motion;
		expect(themeEditor.draft).toEqual({ theme: colors, hue: 120 });
		expect(themeEditor.draft?.theme).not.toHaveProperty("radius");
		closeThemeEditor();
	});

	it("isDirty is false right after opening and true after a draft change", () => {
		openThemeEditor(target, null, false);
		expect(isDirty()).toBe(false);
		themeEditor.draft!.hue = 200;
		expect(isDirty()).toBe(true);
		closeThemeEditor();
		expect(isDirty()).toBe(false);
	});
});
