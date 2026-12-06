import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./default-theme";
import { parseThemeJson } from "./theme-json";

const parse = (theme: unknown) => parseThemeJson(JSON.stringify(theme));
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const edit = (fn: (t: any) => void) => {
	const t = structuredClone(DEFAULT_THEME);
	fn(t);
	return parse(t);
};

describe("parseThemeJson", () => {
	it("accepts the default theme", () => {
		expect(parse(DEFAULT_THEME)).toEqual({ ok: true, theme: DEFAULT_THEME });
	});

	it("rejects broken JSON", () => {
		expect(parseThemeJson("{").ok).toBe(false);
	});

	it("rejects another version", () => {
		const result = parse({ ...DEFAULT_THEME, version: 2 });
		expect(result.ok).toBe(false);
		expect(!result.ok && result.error).toContain("version");
	});

	it("names the bad path", () => {
		const result = edit((t) => (t.layers.l.round = "x"));
		expect(!result.ok && result.error).toContain("layers.l.round");
	});

	it("rejects an invalid manual color", () => {
		const result = edit((t) => (t.text = { kind: "manual", css: "banana" }));
		expect(!result.ok && result.error).toContain("text.css");
	});

	it("rejects round of 0 or less", () => {
		expect(edit((t) => (t.layers.l.round = 0)).ok).toBe(false);
		expect(edit((t) => (t.radius.round = -1)).ok).toBe(false);
	});

	it("rejects bezier x outside 0-1 but allows y overshoot", () => {
		expect(edit((t) => (t.motion.easeOut[0] = 1.5)).ok).toBe(false);
		expect(edit((t) => (t.motion.easeOut[1] = 1.5)).ok).toBe(true);
	});

	it("rejects out-of-range lightness, chroma, alpha and durations", () => {
		expect(edit((t) => (t.accent.l = 101)).ok).toBe(false);
		expect(edit((t) => (t.accent.chroma.c = -0.1)).ok).toBe(false);
		expect(edit((t) => (t.overlay.alpha = 2)).ok).toBe(false);
		expect(edit((t) => (t.motion.durations.fast = -1)).ok).toBe(false);
	});
});
