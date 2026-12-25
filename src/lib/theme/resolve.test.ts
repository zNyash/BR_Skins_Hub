import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./default-theme";
import { colorAt, colorCss, resolvePalette } from "./resolve";

describe("colorCss", () => {
	it.each([
		[{ l: 50, c: 0.1, h: 0, follow: true }, "oklch(50% 0.1 var(--hue))"],
		[{ l: 50, c: 0.1, h: -30, follow: true }, "oklch(50% 0.1 calc(var(--hue) - 30))"],
		[{ l: 50, c: 0.1, h: 120, follow: false }, "oklch(50% 0.1 120)"],
		[{ l: 50, c: 0.1, h: 120, alpha: 0.5, follow: false }, "oklch(50% 0.1 120 / 0.5)"]
	])("%o → %s", (color, css) => {
		expect(colorCss(color)).toBe(css);
	});
});

describe("colorAt", () => {
	it("turns a following offset into degrees, wrapped", () => {
		expect(colorAt({ l: 50, c: 0.1, h: 20, follow: true }, 350).h).toBe(10);
	});
});

describe("resolvePalette", () => {
	it("gives a status matching the accent the accent's L and C at its own hue", () => {
		const palette = resolvePalette(DEFAULT_THEME);
		expect(palette.success).toEqual({ l: 78, c: 0.145, h: 145, follow: false });
		expect(palette["on-error"]).toEqual({ l: 13, c: 0.1, h: 25, follow: false });
	});

	it("lets a layer set by hand win over the curve", () => {
		const color = { l: 30, c: 0.05, h: 200, follow: false };
		const theme = {
			...DEFAULT_THEME,
			layers: { ...DEFAULT_THEME.layers, overrides: { "layer-2": color } }
		};
		expect(resolvePalette(theme)["layer-2"]).toEqual(color);
	});
});
