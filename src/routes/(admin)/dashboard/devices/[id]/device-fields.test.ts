import { describe, expect, it } from "vitest";
import type { Id } from "$convex/_generated/dataModel";
import type { Device } from "$lib/types";
import {
	deviceBody,
	draftChanged,
	draftError,
	newColor,
	snapshotFromDevice
} from "./device-fields";

const device = (extra: Partial<Device> = {}): Device => ({
	_id: "d1" as Id<"devices">,
	_creationTime: 0,
	name: "Wacom CTL-472",
	type: "tablet",
	...extra
});

describe("snapshotFromDevice", () => {
	it("turns missing sizes into empty fields", () => {
		expect(snapshotFromDevice(device())).toEqual({
			name: "Wacom CTL-472",
			type: "tablet",
			full_w: "",
			full_h: "",
			image: null,
			colors: []
		});
	});

	it("keeps sizes and the image", () => {
		const d = snapshotFromDevice(device({ full_w: 152, full_h: 95, image_url: "https://x/a.png" }));
		expect(d.full_w).toBe("152");
		expect(d.image).toEqual({ id: "https://x/a.png", kind: "url", url: "https://x/a.png" });
	});
});

describe("draftChanged", () => {
	it("is false for a fresh snapshot", () => {
		const base = snapshotFromDevice(device());
		expect(draftChanged(snapshotFromDevice(device()), base)).toBe(false);
	});

	it("notices a type change and an image swap", () => {
		const base = snapshotFromDevice(device({ image_url: "https://x/a.png" }));
		expect(draftChanged({ ...base, type: "mouse" }, base)).toBe(true);
		expect(
			draftChanged({ ...base, image: { id: "blob:1", kind: "url", url: "blob:1" } }, base)
		).toBe(true);
		expect(draftChanged({ ...base, image: null }, base)).toBe(true);
	});
});

describe("draftError", () => {
	const draft = snapshotFromDevice(device());

	it("requires a name", () => {
		expect(draftError({ ...draft, name: "  " })).toBe("Give the device a name.");
	});

	it("rejects sizes that aren't positive numbers on tablets", () => {
		expect(draftError({ ...draft, full_w: "0" })).toBe("Width must be a positive number.");
		expect(draftError({ ...draft, full_w: "abc" })).toBe("Width must be a positive number.");
		expect(draftError({ ...draft, full_w: "0x10" })).toBe("Width must be a positive number.");
		expect(draftError({ ...draft, full_w: "1e3" })).toBe("Width must be a positive number.");
		expect(draftError({ ...draft, full_w: "152.5" })).toBeNull();
		expect(draftError({ ...draft, full_h: "-2" })).toBe("Height must be a positive number.");
		expect(draftError({ ...draft, full_w: "152.5", full_h: "" })).toBeNull();
	});

	it("ignores sizes on other types", () => {
		expect(draftError({ ...draft, type: "mouse", full_w: "abc" })).toBeNull();
	});

	it("blocks saving while the image is still being cleaned", () => {
		expect(draftError(draft, true)).toBe("Wait for the background removal to finish.");
		expect(draftError(draft, false)).toBeNull();
	});
});

describe("deviceBody", () => {
	const draft = snapshotFromDevice(device());

	it("drops sizes from non-tablets", () => {
		expect(deviceBody({ ...draft, type: "mouse", full_w: "1", full_h: "2" }, undefined)).toEqual({
			name: "Wacom CTL-472",
			type: "mouse"
		});
	});

	it("sends only the sizes that are filled, as numbers", () => {
		expect(
			deviceBody({ ...draft, name: " T ", full_w: "152", full_h: "" }, "https://x/a.png")
		).toEqual({ name: "T", type: "tablet", full_w: 152, image_url: "https://x/a.png" });
	});
});

describe("colors", () => {
	const mouse = device({
		name: "G Pro",
		type: "mouse",
		colors: [{ name: "Black", image_url: "https://x/b.png" }, { name: "White" }]
	});
	const color = (name: string) => ({ ...newColor(), name });

	it("loads each color with its photo", () => {
		const d = snapshotFromDevice(mouse);
		expect(d.colors.map((c) => [c.name, c.image?.id ?? null])).toEqual([
			["Black", "https://x/b.png"],
			["White", null]
		]);
	});

	it("notices a renamed, added or removed color, but not new row keys", () => {
		const base = snapshotFromDevice(mouse);
		expect(draftChanged(snapshotFromDevice(mouse), base)).toBe(false);
		expect(draftChanged({ ...base, colors: [base.colors[0], color("Red")] }, base)).toBe(true);
		expect(draftChanged({ ...base, colors: [base.colors[0]] }, base)).toBe(true);
	});

	it("needs every color named once", () => {
		const d = snapshotFromDevice(mouse);
		expect(draftError({ ...d, colors: [color("Black"), color(" ")] })).toBe(
			"Every color needs a name"
		);
		expect(draftError({ ...d, colors: [color("Black"), color(" black")] })).toBe(
			'There\'s already a color called "black"'
		);
		// A tablet's leftover colors are never sent, so they never block a save.
		expect(draftError({ ...d, type: "tablet", colors: [color("")] })).toBeNull();
	});

	it("sends the colors with their photo urls, only for mice and keyboards", () => {
		const d = snapshotFromDevice(mouse);
		expect(deviceBody(d, undefined, ["https://x/b.png", undefined]).colors).toEqual([
			{ name: "Black", image_url: "https://x/b.png" },
			{ name: "White" }
		]);
		expect(deviceBody({ ...d, type: "monitor" }, undefined)).not.toHaveProperty("colors");
		expect(deviceBody({ ...d, colors: [] }, undefined)).not.toHaveProperty("colors");
	});
});
