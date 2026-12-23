import { describe, expect, it } from "vitest";
import { placePopover } from "./place";

const viewport = { width: 1000, height: 800 };
const popover = { width: 300, height: 150 };

describe("placePopover", () => {
	it("opens below the trigger, aligned to its left edge", () => {
		const trigger = { top: 100, left: 200, width: 80, height: 20 };
		expect(placePopover(trigger, popover, viewport)).toEqual({ top: 128, left: 200 });
	});

	it("flips above when there is no room below", () => {
		const trigger = { top: 700, left: 200, width: 80, height: 20 };
		expect(placePopover(trigger, popover, viewport)).toEqual({ top: 542, left: 200 });
	});

	it("clamps to the right edge", () => {
		const trigger = { top: 100, left: 900, width: 80, height: 20 };
		expect(placePopover(trigger, popover, viewport).left).toBe(692);
	});
});

describe("placePopover, centered", () => {
	const viewport = { width: 1000, height: 800 };
	it("centers the popover under the trigger", () => {
		const trigger = { top: 100, left: 300, width: 200, height: 50 };
		expect(placePopover(trigger, { width: 100, height: 40 }, viewport, "center").left).toBe(350);
	});
	it("still stays inside the viewport", () => {
		const trigger = { top: 100, left: 0, width: 40, height: 50 };
		expect(placePopover(trigger, { width: 300, height: 40 }, viewport, "center").left).toBe(8);
	});
});
