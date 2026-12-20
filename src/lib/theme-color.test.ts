import { describe, expect, it } from "vitest";
import { siteDefaultPlayerTheme } from "./theme/default-theme";
import type { PlayerTheme } from "./theme/model";
import { colorFromCss } from "./theme/picker";
import { ogPalette, themeColor } from "./theme-color";

const colors = siteDefaultPlayerTheme();
const themed: PlayerTheme = {
	...colors,
	// Stored at L 0.1 / C 0.001 / H 1° precision, so the hex can be one step off the typed one.
	accent: colorFromCss("#58a6ff")!,
	layers: { ...colors.layers, overrides: { surface: colorFromCss("#05080e")! } }
};

describe("share colors", () => {
	it("follow the player's theme, not just their hue", () => {
		const palette = ogPalette({ hue: 280, chroma: 1, theme: themed });
		expect(palette.accent).toBe("#57a6ff");
		expect(palette.surface).toBe("#05080e");
		expect(themeColor({ hue: 280, chroma: 1, theme: themed })).toBe("#57a6ff");
	});

	it("use the site default at the player's hue when there's no theme", () => {
		expect(ogPalette({ hue: 280, chroma: 1, theme: null })).not.toEqual(ogPalette(null));
		expect(ogPalette({ hue: 280, chroma: 1, theme: null }).accent).toBe(
			themeColor({ hue: 280, chroma: 1, theme: null })
		);
		expect(ogPalette(null).accent).toBe(themeColor(null));
	});
});
