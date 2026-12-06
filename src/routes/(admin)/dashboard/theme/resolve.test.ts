import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./default-theme";
import type { Theme } from "./model";
import { hueCss, hueValue, resolvePalette, swatchCss, tokenCss } from "./resolve";

const clone = (): Theme => structuredClone(DEFAULT_THEME);

describe("hueCss", () => {
	it("writes each hue source", () => {
		expect(hueCss({ kind: "page" })).toBe("var(--hue)");
		expect(hueCss({ kind: "offset", deg: 30 })).toBe("calc(var(--hue) + 30)");
		expect(hueCss({ kind: "offset", deg: -30 })).toBe("calc(var(--hue) - 30)");
		expect(hueCss({ kind: "fixed", deg: 145 })).toBe("145");
	});
});

describe("hueValue", () => {
	it("wraps an offset past 360", () => {
		expect(hueValue({ kind: "offset", deg: 30 }, 350)).toBe(20);
	});
});

describe("resolvePalette", () => {
	it("resolves the default layers and linked status colors", () => {
		const p = resolvePalette(DEFAULT_THEME);
		expect(p["layer-3"]).toEqual({
			kind: "derived",
			l: 32,
			chroma: { kind: "fixed", c: 0.035 },
			hue: { kind: "page" }
		});
		expect(p["on-success"]).toEqual({
			kind: "derived",
			l: 13,
			chroma: { kind: "fixed", c: 0.1 },
			hue: { kind: "fixed", deg: 145 }
		});
	});

	it("changes only an unlinked status color", () => {
		const before = resolvePalette(DEFAULT_THEME);
		const theme = clone();
		theme.status.warning.linked = false;
		theme.status.warning.color = {
			kind: "derived",
			l: 60,
			chroma: { kind: "fixed", c: 0.16 },
			hue: { kind: "fixed", deg: 90 }
		};
		const after = resolvePalette(theme);
		expect(after.warning).toMatchObject({ l: 60 });
		expect({ ...after, warning: before.warning }).toEqual(before);
	});

	it("replaces only the overridden layer", () => {
		const before = resolvePalette(DEFAULT_THEME);
		const theme = clone();
		theme.layers.overrides["layer-2"] = { kind: "manual", css: "#000" };
		const after = resolvePalette(theme);
		expect(after["layer-2"]).toEqual({ kind: "manual", css: "#000" });
		expect({ ...after, "layer-2": before["layer-2"] }).toEqual(before);
	});

	it("samples a chroma series across the layers", () => {
		const theme = clone();
		theme.layers.chroma = {
			kind: "series",
			series: { from: 0.01, to: 0.05, curve: [0, 0, 1, 1], round: 0.001, pins: {} }
		};
		const p = resolvePalette(theme);
		expect(p.crust).toMatchObject({ chroma: { kind: "fixed", c: 0.01 } });
		expect(p["layer-5"]).toMatchObject({ chroma: { kind: "fixed", c: 0.05 } });
	});
});

describe("tokenCss", () => {
	it("throws on an invalid hand-picked color", () => {
		expect(() => tokenCss({ kind: "manual", css: "banana" })).toThrow("Invalid color: banana");
	});

	it("converts a hand-picked color to an oklch literal", () => {
		expect(tokenCss({ kind: "manual", css: "#e8f0a0" })).toMatch(
			/^oklch\(\d+(\.\d)?% \d(\.\d+)? \d+\)$/
		);
	});
});

describe("swatchCss", () => {
	it("resolves the page hue to a number", () => {
		expect(swatchCss(DEFAULT_THEME.accent, 250)).toBe("oklch(75% 0.16 250)");
	});

	it("keeps alpha", () => {
		expect(swatchCss(DEFAULT_THEME.overlay, 250)).toBe("oklch(0% 0 0 / 0.6)");
	});

	it("shows nothing for an invalid hand-picked color instead of throwing", () => {
		expect(swatchCss({ kind: "manual", css: "banana" }, 250)).toBe("transparent");
	});
});
