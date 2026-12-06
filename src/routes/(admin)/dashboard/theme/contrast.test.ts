import { describe, expect, it } from "vitest";
import { contrastReport } from "./contrast";
import { DEFAULT_THEME } from "./default-theme";

describe("contrastReport", () => {
	const rows = contrastReport(DEFAULT_THEME, 0);
	const find = (text: string, bg: string) => rows.find((r) => r.text === text && r.bg === bg)!;

	it("has 18 rows", () => {
		expect(rows).toHaveLength(18);
	});

	it("matches reference values", () => {
		const a = find("text", "crust");
		expect(a.lc).toBeCloseTo(85.8, 0);
		expect(a.pass).toBe(true);
		const b = find("text-muted", "layer-5");
		expect(b.lc).toBeCloseTo(33.8, 0);
		expect(b.pass).toBe(false);
		const c = find("on-accent-color", "accent-color");
		expect(c.lc).toBeCloseTo(56.5, 0);
		expect(c.pass).toBe(false);
	});
});
