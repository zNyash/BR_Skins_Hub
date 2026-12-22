import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./default-theme";
import { themeToCss } from "./emit";

const TOKENS_CSS = new URL("../../../packages/ui/src/tokens.css", import.meta.url);

// D18: the default theme and the committed tokens.css must stay in sync.
describe("DEFAULT_THEME", () => {
	const css = themeToCss(DEFAULT_THEME);

	it("generates the committed tokens.css", () => {
		expect(css).toBe(readFileSync(TOKENS_CSS, "utf8"));
	});
});
