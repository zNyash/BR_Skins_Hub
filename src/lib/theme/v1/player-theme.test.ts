import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./default-theme";
import {
	THEME_MAX_BYTES,
	colorDeclarations,
	exportThemeFile,
	parseThemeFile,
	applyIntensity,
	type PlayerTheme
} from "./player-theme";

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

describe("applyIntensity", () => {
	it("scales layer chroma, overrides and text", () => {
		const t = structuredClone(playerTheme);
		t.layers.overrides["layer-2"] = {
			kind: "derived",
			chroma: { kind: "fixed", c: 0.04 },
			l: { kind: "fixed", value: 0.3 }
		} as never;
		t.text = {
			kind: "derived",
			chroma: { kind: "fixed", c: 0.02 },
			l: { kind: "fixed", value: 0.9 }
		} as never;
		t.textMuted = {
			kind: "derived",
			chroma: { kind: "fixed", c: 0.01 },
			l: { kind: "fixed", value: 0.7 }
		} as never;
		const scaled = applyIntensity(t, 0.5);
		const chroma = t.layers.chroma;
		const factor = chroma.kind === "follow" ? chroma.factor : NaN;
		expect(scaled.layers.chroma).toEqual({
			kind: "follow",
			factor: Number((factor * 0.5).toFixed(4))
		});
		expect((scaled.layers.overrides["layer-2"] as { chroma: unknown }).chroma).toEqual({
			kind: "fixed",
			c: 0.02
		});
		expect((scaled.text as { chroma: unknown }).chroma).toEqual({ kind: "fixed", c: 0.01 });
		expect((scaled.textMuted as { chroma: unknown }).chroma).toEqual({ kind: "fixed", c: 0.005 });
	});

	it("scales a layer chroma series", () => {
		const t = structuredClone(playerTheme);
		t.layers.chroma = {
			kind: "series",
			series: { ...t.layers.l, from: 0.02, to: 0.04, pins: { "layer-2": 0.03 } }
		};
		const scaled = applyIntensity(t, 2);
		const c = scaled.layers.chroma;
		expect(c.kind).toBe("series");
		if (c.kind !== "series") return;
		expect(c.series.from).toBe(0.04);
		expect(c.series.to).toBe(0.08);
		expect(c.series.pins["layer-2"]).toBe(0.06);
	});

	it("leaves accent, on-accent, status, overlay and aliases alone", () => {
		const scaled = applyIntensity(playerTheme, 0);
		expect(scaled.accent).toEqual(playerTheme.accent);
		expect(scaled.onAccent).toEqual(playerTheme.onAccent);
		expect(scaled.status).toEqual(playerTheme.status);
		expect(scaled.overlay).toEqual(playerTheme.overlay);
		expect(scaled.aliases).toEqual(playerTheme.aliases);
	});

	it("never scales hand-picked colors", () => {
		const t = structuredClone(playerTheme);
		t.text = { kind: "manual", css: "#ebdbb2" };
		expect(applyIntensity(t, 0).text).toEqual({ kind: "manual", css: "#ebdbb2" });
	});
});
