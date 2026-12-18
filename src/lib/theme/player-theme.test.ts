import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./default-theme";
import { PALETTE_NAMES } from "./model";
import {
	THEME_MAX_BYTES,
	colorDeclarations,
	exportThemeFile,
	parseThemeFile,
	scaleChroma,
	type PlayerTheme
} from "./player-theme";
import { resolvePalette } from "./resolve";

const { radius: _radius, motion: _motion, ...theme } = DEFAULT_THEME;
void _radius;
void _motion;
const playerTheme: PlayerTheme = theme;

describe("parseThemeFile", () => {
	it("parses a full generator theme and drops radius and motion", () => {
		const result = parseThemeFile(JSON.stringify(DEFAULT_THEME));
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.file.theme).not.toHaveProperty("radius");
		expect(result.file.theme).not.toHaveProperty("motion");
		expect(result.file.hue).toBeNull();
	});

	it("round-trips an exported file", () => {
		const parsed = parseThemeFile(exportThemeFile({ theme: playerTheme, hue: 120 }));
		expect(parsed).toEqual({ ok: true, file: { theme: playerTheme, hue: 120 } });
	});

	it("rounds a fractional hue, since the profile stores whole degrees", () => {
		const parsed = parseThemeFile(exportThemeFile({ theme: playerTheme, hue: 359.6 }));
		expect(parsed.ok && parsed.file.hue).toBe(360);
	});

	it("rejects a hand-picked color carrying CSS", () => {
		const bad = structuredClone(playerTheme);
		bad.text = { kind: "manual", css: "red;}body{display:none}" };
		expect(parseThemeFile(exportThemeFile({ theme: bad, hue: null })).ok).toBe(false);
	});

	it("rejects more than THEME_MAX_BYTES", () => {
		expect(parseThemeFile(" ".repeat(THEME_MAX_BYTES + 1)).ok).toBe(false);
	});
});

describe("colorDeclarations", () => {
	it("emits no radius, motion or duration", () => {
		const decls = colorDeclarations(playerTheme);
		const value =
			/^(oklch\([\d.% ]+( (\d+(\.\d+)?|calc\(var\(--hue\) [+-] [\d.]+\)|var\(--hue\)))?( \/ [\d.]+)?\)|var\(--[a-z0-9-]+\))$/;
		expect(decls.length).toBeGreaterThan(0);
		for (const [name, css] of decls) {
			expect(name).not.toMatch(/^(radius|ease|duration)/);
			expect(css).toMatch(value);
		}
	});
});

describe("scaleChroma", () => {
	it("at 0 leaves no chroma on derived tokens and keeps manual ones", () => {
		const manual = structuredClone(playerTheme);
		manual.text = { kind: "manual", css: "oklch(0.9 0.1 200)" };
		const scaled = scaleChroma(manual, 0);
		const before = resolvePalette(manual);
		const after = resolvePalette(scaled);
		for (const name of PALETTE_NAMES) {
			const token = after[name];
			if (token.kind === "derived") {
				expect(token.chroma).toEqual({ kind: "fixed", c: 0 });
			} else {
				expect(token).toEqual(before[name]);
			}
		}
		expect(after.text).toEqual({ kind: "manual", css: "oklch(0.9 0.1 200)" });
	});
});
