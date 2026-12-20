import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_THEME, siteDefaultPlayerTheme } from "./default-theme";
import type { Color } from "./model";
import {
	THEME_MAX_BYTES,
	applyIntensity,
	colorDeclarations,
	exportThemeFile,
	intensityEffect,
	parseThemeFile
} from "./player-theme";

const theme = siteDefaultPlayerTheme();
const exact: Color = { l: 50, c: 0.1, h: 200, follow: false };

describe("parseThemeFile", () => {
	it("parses a full generator theme and drops radius and motion", () => {
		const result = parseThemeFile(JSON.stringify(DEFAULT_THEME));
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.file.theme).not.toHaveProperty("radius");
		expect(result.file.hue).toBeNull();
	});

	it("round-trips an exported file, written as version 2", () => {
		const text = exportThemeFile({ theme, hue: 120 });
		expect(JSON.parse(text).version).toBe(2);
		expect(parseThemeFile(text)).toEqual({ ok: true, file: { theme, hue: 120 } });
	});

	it("reads a version 1 export file and upgrades it", () => {
		const raw = readFileSync(new URL("./fixtures/odd-values.json", import.meta.url), "utf8");
		const parsed = parseThemeFile(raw);
		expect(parsed.ok && parsed.file.theme.version).toBe(2);
		expect(parsed.ok && parsed.file.hue).toBe(350);
	});

	it("rejects a version 1 hand-picked color carrying CSS", () => {
		const raw = readFileSync(new URL("./fixtures/odd-values.json", import.meta.url), "utf8");
		const bad = raw.replace('"#11223380"', '"red;}body{display:none}"');
		expect(parseThemeFile(bad).ok).toBe(false);
	});

	it("rejects more than THEME_MAX_BYTES", () => {
		expect(parseThemeFile(" ".repeat(THEME_MAX_BYTES + 1)).ok).toBe(false);
	});
});

describe("colorDeclarations", () => {
	it("emits only oklch values and var references", () => {
		const value =
			/^(oklch\([\d.% ]+( (-?\d+(\.\d+)?|calc\(var\(--hue\) [+-] [\d.]+\)|var\(--hue\)))?( \/ [\d.]+)?\)|var\(--[a-z0-9-]+\))$/;
		for (const [name, css] of colorDeclarations(theme)) {
			expect(name).not.toMatch(/^(radius|ease|duration)/);
			expect(css).toMatch(value);
		}
	});
});

describe("applyIntensity", () => {
	it("scales following text and leaves exact text", () => {
		const scaled = applyIntensity({ ...theme, textMuted: exact }, 0.5);
		expect(scaled.text.c).toBe(0.0125);
		expect(scaled.textMuted).toEqual(exact);
	});

	it("leaves accent, status and overlay", () => {
		const scaled = applyIntensity(theme, 0);
		expect(scaled.accent).toEqual(theme.accent);
		expect(scaled.status).toEqual(theme.status);
		expect(scaled.overlay).toEqual(theme.overlay);
	});

	it("scales the curve only while the layers follow the page", () => {
		expect(applyIntensity(theme, 0.5).layers.chroma).toEqual({ kind: "follow", factor: 0.0006 });
		const fixedHue = { ...theme, layers: { ...theme.layers, hue: { follow: false, h: 30 } } };
		expect(applyIntensity(fixedHue, 0.5).layers.chroma).toEqual(theme.layers.chroma);
	});
});

describe("intensityEffect", () => {
	it("is all for the site default", () => {
		expect(intensityEffect(theme)).toBe("all");
	});

	it("is some with one exact layer", () => {
		const one = { ...theme, layers: { ...theme.layers, overrides: { crust: exact } } };
		expect(intensityEffect(one)).toBe("some");
	});

	it("is none when every layer and text color is exact (gruvbox)", () => {
		const raw = readFileSync(new URL("./fixtures/gruvbox.json", import.meta.url), "utf8");
		const parsed = parseThemeFile(raw);
		expect(parsed.ok && intensityEffect(parsed.file.theme)).toBe("none");
	});
});
