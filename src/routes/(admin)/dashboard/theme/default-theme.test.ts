import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./default-theme";
import { themeToCss } from "./emit";

const TOKENS_CSS = new URL("../../../../../packages/ui/src/tokens.css", import.meta.url);

// D18: the default theme and the committed tokens.css must stay in sync.
describe("DEFAULT_THEME", () => {
	const css = themeToCss(DEFAULT_THEME);

	it("generates the committed tokens.css", () => {
		expect(css).toBe(readFileSync(TOKENS_CSS, "utf8"));
	});

	it("reproduces today's values", () => {
		const lines = css.split("\n").map((line) => line.trim());
		for (const expected of [
			"--crust: oklch(12% 0.013 var(--hue));",
			"--surface: oklch(17% 0.019 var(--hue));",
			"--layer-1: oklch(21% 0.023 var(--hue));",
			"--layer-2: oklch(26% 0.029 var(--hue));",
			"--layer-3: oklch(32% 0.035 var(--hue));",
			"--layer-4: oklch(38% 0.042 var(--hue));",
			"--layer-5: oklch(44% 0.048 var(--hue));",
			"--text: oklch(90% 0.025 var(--hue));",
			"--accent-color: oklch(75% 0.16 var(--hue));",
			"--on-accent-color: oklch(13% 0.1 var(--hue));",
			"--success: oklch(75% 0.16 145);",
			"--on-error: oklch(13% 0.1 25);",
			"--destructive: oklch(68% 0.2 25);",
			"--overlay: oklch(0% 0 0 / 0.6);",
			"--radius: var(--radius-md);",
			"--radius-xs: 2px;",
			"--radius-xl: 8px;",
			"--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);"
		]) {
			expect(lines).toContain(expected);
		}
	});
});
