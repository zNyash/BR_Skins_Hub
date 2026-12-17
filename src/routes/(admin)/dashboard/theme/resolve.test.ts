import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./default-theme";
import type { Theme } from "./model";
import { resolvePalette, swatchCss, tokenCss } from "./resolve";

const clone = (): Theme => structuredClone(DEFAULT_THEME);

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
});

describe("tokenCss", () => {
	it("throws on an invalid hand-picked color", () => {
		expect(() => tokenCss({ kind: "manual", css: "banana" })).toThrow("Invalid color: banana");
	});
});

describe("swatchCss", () => {
	it("shows nothing for an invalid hand-picked color instead of throwing", () => {
		expect(swatchCss({ kind: "manual", css: "banana" }, 250)).toBe("transparent");
	});
});
