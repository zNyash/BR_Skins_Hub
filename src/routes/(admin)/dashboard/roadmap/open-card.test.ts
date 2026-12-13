import { describe, expect, it } from "vitest";
import { openCardId } from "./open-card";

const url = (search = "") => new URL(`http://x/dashboard/roadmap${search}`);

describe("openCardId", () => {
	it("follows the shallow-routing state, which page.url doesn't reflect", () => {
		expect(openCardId({ card: "a" }, url())).toBe("a");
		expect(openCardId({ card: null }, url("?card=a"))).toBeNull();
	});

	it("falls back to ?card= when the page was loaded from a link", () => {
		expect(openCardId({}, url("?card=a"))).toBe("a");
		expect(openCardId({}, url())).toBeNull();
	});

	it("keeps a closed card closed after invalidate() wipes the state", () => {
		// Loaded from ?card=a, then closed: the address bar lost ?card=, page.url still has it.
		const addressBar = url();
		expect(openCardId({}, addressBar)).toBeNull();
	});
});
