import { describe, expect, it } from "vitest";
import { morphPlayer, transitionKind } from "./transition";

const url = (path: string) => new URL(path, "http://x");

describe("transitionKind", () => {
	it("rises for a new page", () => {
		expect(transitionKind(url("/"), url("/skins"))).toBe("page");
		expect(transitionKind(url("/skins/a"), url("/player/1"))).toBe("page");
	});

	it("crossfades a tab or query change on the same page", () => {
		expect(transitionKind(url("/player/1?tab=skins"), url("/player/1?tab=setup"))).toBe(
			"same-page"
		);
	});

	it("crossfades anything inside the dashboard, whose shell stays put", () => {
		expect(transitionKind(url("/dashboard/players"), url("/dashboard/skins"))).toBe("same-page");
		expect(transitionKind(url("/dashboard/players/a"), url("/dashboard/players/b"))).toBe(
			"same-page"
		);
		expect(transitionKind(url("/dashboard"), url("/dashboard/devices/x?tab=links"))).toBe(
			"same-page"
		);
	});

	it("rises when entering or leaving the dashboard", () => {
		expect(transitionKind(url("/"), url("/dashboard"))).toBe("page");
		expect(transitionKind(url("/dashboard/players"), url("/player/1"))).toBe("page");
	});

	it("rises when there is no previous page", () => {
		expect(transitionKind(undefined, url("/skins"))).toBe("page");
	});
});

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
