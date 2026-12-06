import { describe, expect, it } from "vitest";
import { transitionKind } from "./transition";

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
