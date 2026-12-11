import { describe, expect, it } from "vitest";
import { morphPlayer } from "./morph";

const url = (path: string) => new URL(path, "http://x");

describe("morphPlayer", () => {
	it("morphs from the players list to a profile", () => {
		expect(morphPlayer(url("/"), url("/player/123"))).toBe(123);
		expect(morphPlayer(url("/?q=abc"), url("/player/123?tab=setup"))).toBe(123);
	});

	it("morphs back from a profile to the list", () => {
		expect(morphPlayer(url("/player/123?tab=skins"), url("/"))).toBe(123);
	});

	it("doesn't morph anything else", () => {
		expect(morphPlayer(url("/player/1"), url("/player/2"))).toBeNull();
		expect(morphPlayer(url("/player/1?tab=a"), url("/player/1?tab=b"))).toBeNull();
		expect(morphPlayer(url("/skins"), url("/player/1"))).toBeNull();
		expect(morphPlayer(url("/"), url("/skins"))).toBeNull();
		expect(morphPlayer(url("/player/abc"), url("/"))).toBeNull();
		expect(morphPlayer(undefined, url("/player/1"))).toBeNull();
	});
});
