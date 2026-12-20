import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./theme/v1/default-theme";
import type { PlayerTheme } from "./theme/v1/model";
import { ogPalette, themeColor } from "./theme-color";

const { radius: _radius, motion: _motion, ...colors } = DEFAULT_THEME;
void _radius;
void _motion;
const themed: PlayerTheme = {
	...colors,
	accent: { kind: "manual", css: "#58a6ff" },
	layers: { ...colors.layers, overrides: { surface: { kind: "manual", css: "#05080e" } } }
};

describe("share colors", () => {
	it("follow the player's theme, not just their hue", () => {
		const palette = ogPalette({ hue: 280, chroma: 1, theme: themed });
		expect(palette.accent).toBe("#58a6ff");
		expect(palette.surface).toBe("#05080e");
		expect(themeColor({ hue: 280, chroma: 1, theme: themed })).toBe("#58a6ff");
	});

	it("use the site default at the player's hue when there's no theme", () => {
		expect(ogPalette({ hue: 280, chroma: 1, theme: null })).not.toEqual(ogPalette(null));
		expect(ogPalette({ hue: 280, chroma: 1, theme: null }).accent).toBe(
			themeColor({ hue: 280, chroma: 1, theme: null })
		);
		expect(ogPalette(null).accent).toBe(themeColor(null));
	});
});
