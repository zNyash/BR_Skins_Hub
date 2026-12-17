import { describe, expect, it } from "vitest";
import {
	cleanDevice,
	deleteError,
	deviceEditError,
	deviceImages,
	nameKey,
	relinkNeeded,
	restoreError,
	type DeviceLike
} from "./devices";

const ctl: DeviceLike = {
	_id: "d1",
	name: "Wacom CTL-472",
	type: "tablet",
	otd_path: "Wacom/CTL-472"
};
const mouse: DeviceLike = { _id: "d2", name: "Logitech G Pro", type: "mouse" };

describe("nameKey", () => {
	it("trims, collapses spaces and lowercases", () => {
		expect(nameKey("  Wacom   CTL-472 ")).toBe("wacom ctl-472");
	});
});

describe("cleanDevice", () => {
	it("drops sizes from non-tablets and trims the name", () => {
		expect(cleanDevice({ name: " X ", type: "mouse", full_w: 1, full_h: 2 })).toEqual({
			name: "X",
			type: "mouse"
		});
	});

	it("keeps sizes on tablets", () => {
		expect(cleanDevice({ name: "X", type: "tablet", full_w: 1, full_h: 2 })).toEqual({
			name: "X",
			type: "tablet",
			full_w: 1,
			full_h: 2
		});
	});
});

describe("cleanDevice colors", () => {
	const colors = [{ name: "  Pure   White ", image_url: "w" }, { name: "Black" }];

	it("makes the first color's photo the device image", () => {
		expect(cleanDevice({ name: "X", type: "mouse", image_url: "old", colors }).image_url).toBe("w");
	});

	it("keeps colors on mice and keyboards, names trimmed", () => {
		expect(cleanDevice({ name: "X", type: "mouse", colors }).colors).toEqual([
			{ name: "Pure White", image_url: "w" },
			{ name: "Black" }
		]);
		expect(cleanDevice({ name: "X", type: "keyboard", colors }).colors).toHaveLength(2);
	});

	it("drops colors from tablets and monitors, and an empty list", () => {
		expect(cleanDevice({ name: "X", type: "tablet", colors })).not.toHaveProperty("colors");
		expect(cleanDevice({ name: "X", type: "monitor", colors })).not.toHaveProperty("colors");
		expect(cleanDevice({ name: "X", type: "mouse", colors: [] })).not.toHaveProperty("colors");
	});
});

describe("deviceImages", () => {
	it("lists the device's photo and its colors' photos, once each", () => {
		expect(
			deviceImages({
				image_url: "a",
				colors: [{ name: "A", image_url: "a" }, { name: "B", image_url: "b" }, { name: "C" }]
			})
		).toEqual(["a", "b"]);
		expect(deviceImages({})).toEqual([]);
	});
});

describe("deviceEditError colors", () => {
	const withColors = (...names: string[]) => ({
		name: "M",
		type: "mouse" as const,
		colors: names.map((name) => ({ name }))
	});

	it("needs a name on every color", () => {
		expect(deviceEditError(withColors("Black", " "), null, [])?.key).toBe(
			"errors.device.color_name_required"
		);
	});

	it("refuses two colors with the same name, case and spacing aside", () => {
		expect(deviceEditError(withColors("Black", " black "), null, [])).toEqual({
			status: 400,
			key: "errors.device.duplicate_color",
			params: { name: " black " }
		});
	});

	it("caps the name length and the count", () => {
		expect(deviceEditError(withColors("x".repeat(31)), null, [])?.key).toBe(
			"errors.device.color_name_long"
		);
		const many = Array.from({ length: 13 }, (_, i) => `C${i}`);
		expect(deviceEditError(withColors(...many), null, [])?.key).toBe(
			"errors.device.too_many_colors"
		);
		expect(deviceEditError(withColors("Black", "White"), null, [])).toBeNull();
	});
});

describe("deviceEditError", () => {
	it("requires a name", () => {
		expect(deviceEditError({ name: "  ", type: "mouse" }, null, [])).toEqual({
			status: 400,
			key: "errors.device.name_required"
		});
	});

	it("rejects sizes that aren't positive", () => {
		expect(deviceEditError({ name: "T", type: "tablet", full_w: 0 }, null, [])).toEqual({
			status: 400,
			key: "errors.device.width_positive"
		});
		expect(deviceEditError({ name: "T", type: "tablet", full_h: -3 }, null, [])).toEqual({
			status: 400,
			key: "errors.device.height_positive"
		});
	});

	it("rejects a new device whose name differs only in case and spacing", () => {
		expect(deviceEditError({ name: "wacom ctl-472 ", type: "tablet" }, null, [ctl])).toEqual({
			status: 409,
			key: "errors.device.duplicate_tablet",
			params: { name: "Wacom CTL-472" }
		});
	});

	it("allows the same name on another type", () => {
		expect(deviceEditError({ name: "Wacom CTL-472", type: "mouse" }, null, [ctl])).toBeNull();
	});

	it("doesn't check names on an edit that keeps name and type", () => {
		const twin = { ...mouse, _id: "d3" };
		expect(
			deviceEditError({ name: "Logitech G Pro", type: "mouse" }, mouse, [mouse, twin])
		).toBeNull();
	});

	it("doesn't count the device itself as a duplicate", () => {
		expect(deviceEditError({ name: "logitech g pro", type: "mouse" }, mouse, [mouse])).toBeNull();
	});

	it("keeps imported tablets as tablets", () => {
		expect(deviceEditError({ name: ctl.name, type: "mouse" }, ctl, [ctl])).toEqual({
			status: 409,
			key: "errors.device.imported_type"
		});
	});
});

describe("restoreError", () => {
	const deleted: DeviceLike = { _id: "d9", name: "wacom  ctl-472", type: "tablet" };

	it("refuses while a live device of the same type has the name", () => {
		expect(restoreError(deleted, [ctl, mouse])).toMatchObject({
			status: 409,
			key: "errors.device.duplicate_tablet",
			params: { name: "Wacom CTL-472" }
		});
	});

	it("allows a free name, or the same name on another type", () => {
		expect(restoreError(deleted, [mouse])).toBeNull();
		expect(restoreError({ ...deleted, type: "mouse", name: "Wacom CTL-472" }, [ctl])).toBeNull();
	});
});

describe("deleteError", () => {
	it("refuses imported tablets", () => {
		expect(deleteError(ctl)).toEqual({
			status: 409,
			key: "errors.device.imported_delete"
		});
	});

	it("allows hand-made devices", () => {
		expect(deleteError(mouse)).toBeNull();
	});
});

describe("relinkNeeded", () => {
	it("is true for a new device", () => {
		expect(relinkNeeded({ name: "Wacom CTL-472", type: "tablet" }, null)).toBe(true);
	});

	it("is true when the name changes", () => {
		expect(relinkNeeded({ name: "Wacom CTL-480", type: "tablet" }, ctl)).toBe(true);
	});

	it("is false when only spacing and case change", () => {
		expect(relinkNeeded({ name: " wacom  ctl-472 ", type: "tablet" }, ctl)).toBe(false);
	});

	it("is true when the type changes", () => {
		expect(relinkNeeded({ name: "Logitech G Pro", type: "keyboard" }, mouse)).toBe(true);
	});

	it("is false for an image-only edit", () => {
		expect(
			relinkNeeded({ name: mouse.name, type: "mouse", image_url: "https://x.test/a.png" }, mouse)
		).toBe(false);
	});
});
