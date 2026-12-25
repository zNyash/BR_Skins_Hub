import { describe, expect, it } from "vitest";
import { entrancePlays } from "./entrance.svelte";

const list = new URL("https://x/");
const skins = new URL("https://x/skins");
const profile = new URL("https://x/player/1?tab=skins");

describe("entrancePlays", () => {
	it("plays on a link from another page", () => {
		expect(entrancePlays("link", skins, list, false)).toBe(true);
	});
	it("skips Back and Forward", () => {
		expect(entrancePlays("popstate", skins, list, false)).toBe(false);
	});
	it("skips query changes on the same page", () => {
		expect(entrancePlays("goto", profile, new URL("https://x/player/1?tab=setup"), false)).toBe(
			false
		);
	});
	it("skips when the morph runs", () => {
		expect(entrancePlays("link", list, profile, true)).toBe(false);
	});
});
