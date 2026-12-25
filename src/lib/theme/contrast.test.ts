import { describe, expect, it } from "vitest";
import { contrastReport } from "./contrast";
import { DEFAULT_THEME } from "./default-theme";

describe("contrastReport", () => {
	const rows = contrastReport(DEFAULT_THEME, 0);
	const find = (text: string, bg: string) => rows.find((r) => r.text === text && r.bg === bg)!;

	it("matches reference values", () => {
		const a = find("text", "crust");
		expect(a.lc).toBeCloseTo(90, 0);
		expect(a.pass).toBe(true);
		const b = find("text-muted", "layer-5");
		expect(b.lc).toBeCloseTo(36.2, 0);
		expect(b.pass).toBe(false);
		const c = find("on-accent-color", "accent-color");
		expect(c.lc).toBeCloseTo(60.9, 0);
		expect(c.pass).toBe(true);
	});
});
