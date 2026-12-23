import { expect, it } from "vitest";
import { mapScroll } from "./scroll";

it("maps the scroll fraction across panes", () => {
	expect(mapScroll({ top: 50, height: 300, client: 100 }, { height: 600, client: 200 })).toBe(100);
});

it("returns 0 when either pane can't scroll", () => {
	expect(mapScroll({ top: 0, height: 100, client: 100 }, { height: 600, client: 200 })).toBe(0);
	expect(mapScroll({ top: 50, height: 300, client: 100 }, { height: 100, client: 200 })).toBe(0);
});

it("clamps past the end", () => {
	expect(mapScroll({ top: 999, height: 300, client: 100 }, { height: 600, client: 200 })).toBe(400);
});
