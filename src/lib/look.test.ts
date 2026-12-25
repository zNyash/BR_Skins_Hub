import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./theme/default-theme";
import {
	carriedLook,
	carriedOn,
	isEmptyLook,
	lookFromStored,
	lookStyle,
	pickLook,
	type Look
} from "./look";

const A: Look = { hue: 100, chroma: 1, theme: null };
const B: Look = { hue: 200, chroma: 1, theme: null };
const P: Look = { hue: 40, chroma: 1, theme: null };
const base = { preview: null, page: undefined, viewer: null, useMine: false, replaceOthers: false };

describe("pickLook", () => {
	it("preview wins everywhere", () => {
		expect(pickLook({ ...base, preview: P, page: A, viewer: B, useMine: true })).toBe(P);
		expect(pickLook({ ...base, preview: P })).toBe(P);
	});

	it("on a profile the owner's look shows", () => {
		expect(pickLook({ ...base, page: A, viewer: B, useMine: true })).toBe(A);
	});

	it("a profile with nothing shows the default, never the visitor's look", () => {
		expect(pickLook({ ...base, page: null, viewer: B, useMine: true })).toBeNull();
	});

	it("replace others shows the viewer's look on a profile", () => {
		expect(pickLook({ ...base, page: A, viewer: B, useMine: true, replaceOthers: true })).toBe(B);
	});

	it("replace others with an empty viewer look keeps the owner's look", () => {
		const empty: Look = { hue: null, chroma: 1, theme: null };
		expect(pickLook({ ...base, page: A, viewer: empty, useMine: true, replaceOthers: true })).toBe(
			A
		);
	});

	it("off a profile: viewer's look only when useMine", () => {
		expect(pickLook({ ...base, viewer: B, useMine: true })).toBe(B);
		expect(pickLook({ ...base, viewer: B })).toBeNull();
	});
});

describe("lookFromStored", () => {
	it("ignores a theme that no longer parses", () => {
		expect(lookFromStored(10, 1, "{bad")).toEqual({ hue: 10, chroma: 1, theme: null });
	});

	it("fills in the defaults for missing values", () => {
		expect(lookFromStored(undefined, undefined, undefined)).toEqual({
			hue: null,
			chroma: 1,
			theme: null
		});
	});
});

describe("lookStyle", () => {
	it("is null for an empty look and sets only --hue for a plain hue", () => {
		expect(isEmptyLook(null)).toBe(true);
		expect(lookStyle({ hue: null, chroma: 1, theme: null })).toBeNull();
		expect(lookStyle({ hue: 120, chroma: 1, theme: null })).toBe("html:root{--hue:120}");
	});

	it("with a theme and no hue leaves --hue to the site", () => {
		const style = lookStyle({ hue: null, chroma: 1, theme: DEFAULT_THEME });
		expect(style).toContain("--surface:");
		expect(style).not.toContain("--hue:");
	});

	it("scales the default theme's colors when only chroma is set", () => {
		const style = lookStyle({ hue: null, chroma: 0.5, theme: null });
		expect(style).toContain("--surface:");
		expect(style).not.toBe(lookStyle({ hue: null, chroma: 1, theme: DEFAULT_THEME }));
	});
});

describe("intensity", () => {
	const T = DEFAULT_THEME as never;
	it("a theme with intensity differs from the same theme at 1", () => {
		expect(lookStyle({ hue: null, chroma: 0.5, theme: T })).not.toEqual(
			lookStyle({ hue: null, chroma: 1, theme: T })
		);
	});

	it("intensity 0 keeps the accent's color", () => {
		const accent = (s: string | null) => s?.match(/--accent-color:[^;}]*/)?.[0];
		expect(accent(lookStyle({ hue: 200, chroma: 0, theme: null }))).toBe(
			accent(lookStyle({ hue: 200, chroma: 1, theme: DEFAULT_THEME as never }))
		);
	});
});

describe("carriedLook", () => {
	const url = (path: string) => new URL(path, "https://x.test");
	const profile = url("/player/1");
	const skin = url("/skins/abc");
	const carried = { path: "/skins/abc", look: A };

	it("a profile's look follows to a skin opened from it, even an empty one", () => {
		expect(carriedLook({ from: profile, to: skin, fromLook: A, current: undefined })).toEqual(
			carried
		);
		expect(carriedLook({ from: profile, to: skin, fromLook: null, current: undefined })).toEqual({
			path: "/skins/abc",
			look: null
		});
	});

	it("the skins list carries nothing", () => {
		const from = url("/skins");
		expect(
			carriedLook({ from, to: skin, fromLook: undefined, current: undefined })
		).toBeUndefined();
	});

	it("a profile linking anywhere but a skin carries nothing", () => {
		const to = url("/skins");
		expect(carriedLook({ from: profile, to, fromLook: A, current: undefined })).toBeUndefined();
	});

	// Leaving the skin page keeps the value until the new page is up, so the old page never
	// flashes the site colors on its way out; carriedOn reads it only on its own skin page.
	it("leaving the skin page doesn't drop it early", () => {
		for (const to of [url("/skins/def"), profile, url("/")]) {
			expect(carriedLook({ from: skin, to, fromLook: undefined, current: carried })).toBe(carried);
		}
	});
});

describe("carriedOn", () => {
	const carried = { path: "/skins/abc", look: A };

	it("shows only on the skin page it was carried to", () => {
		expect(carriedOn(carried, "/skins/abc")).toBe(A);
		expect(carriedOn({ path: "/skins/abc", look: null }, "/skins/abc")).toBeNull();
		expect(carriedOn(carried, "/skins/def")).toBeUndefined();
		expect(carriedOn(carried, "/")).toBeUndefined();
		expect(carriedOn(undefined, "/skins/abc")).toBeUndefined();
	});
});
