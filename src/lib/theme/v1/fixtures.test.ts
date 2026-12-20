import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { declarationsToStyle } from "./emit";
import { colorDeclarations, parseThemeFile } from "./player-theme";

// The CSS these version 1 themes produce today. Version 2 must upgrade them to the same output.
const FIXTURES = ["gruvbox", "github-dark", "odd-values"];

describe("version 1 fixtures", () => {
	it.each(FIXTURES)("%s emits its frozen CSS", async (name) => {
		const raw = readFileSync(new URL(`../fixtures/${name}.json`, import.meta.url), "utf8");
		const parsed = parseThemeFile(raw);
		expect(parsed.ok).toBe(true);
		if (!parsed.ok) return;
		const css = declarationsToStyle(colorDeclarations(parsed.file.theme)).replaceAll("; ", ";\n");
		await expect(css + "\n").toMatchFileSnapshot(`../fixtures/${name}.css`);
	});
});
