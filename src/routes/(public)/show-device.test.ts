import { describe, expect, test } from "vitest";
import { deviceLine, parseShow, showFromQuery } from "./show-device";

describe("deviceLine", () => {
	test("puts the detail a player compares after the model", () => {
		const setup = {
			keyboard: { model: "Wooting 60HE" },
			tablet: { model: "Wacom CTL-472", area_w: 82.4, area_h: 54.8 },
			mouse: { model: "Razer Viper v3", dpi: 1600 },
			monitor: { model: "AOC 24G50F", refresh_hz: 240 }
		};
		expect(deviceLine(setup, "keyboard")).toBe("Wooting 60HE");
		expect(deviceLine(setup, "tablet")).toBe("Wacom CTL-472 · 82×55 mm");
		expect(deviceLine(setup, "mouse")).toBe("Razer Viper v3 · 1600 dpi");
		expect(deviceLine(setup, "monitor")).toBe("AOC 24G50F · 240 Hz");
	});

	test("shows what is there when the model or the detail is missing", () => {
		expect(deviceLine({ tablet: { model: "CTL-480" } }, "tablet")).toBe("CTL-480");
		expect(deviceLine({ tablet: { area_w: 70, area_h: 50 } }, "tablet")).toBe("70×50 mm");
		expect(deviceLine({ tablet: { area_w: 70 } }, "tablet")).toBeNull();
	});

	test("is null for a missing card or no setup", () => {
		expect(deviceLine({}, "mouse")).toBeNull();
		expect(deviceLine(undefined, "keyboard")).toBeNull();
	});
});

describe("showFromQuery", () => {
	test("follows a has:setup filter for a device the control offers", () => {
		expect(showFromQuery("ny has:setup:keyboard")).toBe("keyboard");
		expect(showFromQuery("has:setup:tablet has:setup:mouse")).toBe("mouse");
	});

	test("ignores negated filters, other kinds and plain has:setup", () => {
		expect(showFromQuery("!has:setup:keyboard")).toBeNull();
		expect(showFromQuery("has:setup:pc has:setup")).toBeNull();
		expect(showFromQuery("keyboard")).toBeNull();
	});
});

test("parseShow falls back to setup for anything unknown", () => {
	expect(parseShow("mouse")).toBe("mouse");
	expect(parseShow("pc")).toBe("setup");
	expect(parseShow(null)).toBe("setup");
});
