import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./default-theme";
import { declarationsToStyle, themeDeclarations } from "./emit";

describe("themeDeclarations", () => {
	it("covers palette, aliases, radius and motion, but not the hue", () => {
		const decls = themeDeclarations(DEFAULT_THEME);
		expect(decls).toContainEqual(["card", "var(--layer-1)"]);
		expect(decls).toContainEqual(["radius-md", "4px"]);
		expect(decls).toContainEqual(["ease-out", "cubic-bezier(0.16, 1, 0.3, 1)"]);
		expect(decls).toContainEqual(["duration-fast", "100ms"]);
		expect(decls.some(([name]) => name === "hue")).toBe(false);
	});

	it("writes a custom alias as a literal", () => {
		const theme = structuredClone(DEFAULT_THEME);
		theme.aliases.card = {
			custom: { kind: "derived", l: 50, chroma: { kind: "fixed", c: 0.1 }, hue: { kind: "page" } }
		};
		expect(themeDeclarations(theme)).toContainEqual(["card", "oklch(50% 0.1 var(--hue))"]);
	});
});

describe("declarationsToStyle", () => {
	it("joins declarations into a style attribute", () => {
		expect(
			declarationsToStyle([
				["a", "x"],
				["b", "y"]
			])
		).toBe("--a: x; --b: y");
	});
});
