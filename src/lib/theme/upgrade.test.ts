import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { colorDeclarations, parseThemeFile } from "./player-theme";
import { upgradeColor } from "./upgrade";

const fixture = (name: string) =>
	readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8");

describe("upgrading version 1", () => {
	// The CSS was frozen from the version 1 code (v1/fixtures.test.ts).
	it.each(["gruvbox", "github-dark", "odd-values"])("%s emits the same CSS", (name) => {
		const parsed = parseThemeFile(fixture(name));
		expect(parsed.ok).toBe(true);
		if (!parsed.ok) return;
		expect(parsed.file.theme.version).toBe(2);
		const css = colorDeclarations(parsed.file.theme)
			.map(([n, v]) => `--${n}: ${v};\n`)
			.join("");
		const frozen = readFileSync(new URL(`./fixtures/${name}.css`, import.meta.url), "utf8");
		expect(css).toBe(frozen);
	});

	const derived = { kind: "derived" as const, l: 50, chroma: { kind: "fixed" as const, c: 0.1 } };

	it.each([
		[
			{ ...derived, hue: { kind: "page" as const } },
			{ l: 50, c: 0.1, h: 0, follow: true }
		],
		[
			{ ...derived, hue: { kind: "offset" as const, deg: -30 } },
			{ l: 50, c: 0.1, h: -30, follow: true }
		],
		[
			{ ...derived, hue: { kind: "fixed" as const, deg: 120 } },
			{ l: 50, c: 0.1, h: 120, follow: false }
		],
		[
			{
				kind: "derived" as const,
				l: 50,
				chroma: { kind: "follow" as const, factor: 0.002 },
				hue: { kind: "page" as const }
			},
			{ l: 50, c: 0.1, h: 0, follow: true }
		]
	])("maps %o", (token, color) => {
		expect(upgradeColor(token)).toEqual(color);
	});

	it("turns a hand-picked color into exact numbers at emit precision", () => {
		expect(upgradeColor({ kind: "manual", css: "#ff0000" })).toEqual({
			l: 62.8,
			c: 0.258,
			h: 29,
			follow: false
		});
	});
});
