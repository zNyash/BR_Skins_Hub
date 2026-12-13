import { describe, expect, it } from "vitest";
import type { Id } from "$convex/_generated/dataModel";
import type { PickerDevice } from "$lib/setup/device-catalog";
import type { OtdProfile } from "./otd";
import {
	applyImport,
	keepTyped,
	pickDevice,
	tabletChanged,
	tabletDraftFrom,
	tabletPatch,
	typeModel,
	unlinkDevice
} from "./tablet-draft";

const ctl: PickerDevice = {
	_id: "d1" as Id<"devices">,
	name: "Wacom CTL-472",
	full_w: 152,
	full_h: 95
};
const h420: PickerDevice = { _id: "d2" as Id<"devices">, name: "Huion H420" };

const profile = (tablet: string): OtdProfile => ({
	tablet,
	area: { area_w: 60, area_h: 37.5, center_x: 76, center_y: 47.5, rotation: 0 },
	filters: [
		{ path: "TabletDriverFilters.Hawku.Smoothing", settings: [{ property: "Latency", value: "2" }] }
	]
});

describe("tablet draft", () => {
	it("import links the one catalog device with the file's name", () => {
		const d = tabletDraftFrom(undefined, null);
		const device = applyImport(d, profile("Wacom CTL-472"), [h420, ctl]);
		expect(device).toBe(ctl);
		expect(d.linked).toBe(ctl);
		expect(d.card).toMatchObject({ model: "Wacom CTL-472", device_id: "d1", area_w: 60 });
		expect(d.card.filters).toHaveLength(1);
	});

	it("falls back to the typed name without a catalog", () => {
		const d = tabletDraftFrom({ model: "Huion H420", device_id: h420._id }, h420);
		expect(applyImport(d, profile("Wacom CTL-472"), [])).toBeNull();
		expect(d.linked).toBeNull();
		expect(d.card.model).toBe("Wacom CTL-472");
		expect(d.card.device_id).toBeUndefined();
		expect(d.card).toMatchObject({ area_w: 60, center_y: 47.5 });
		expect(d.card.filters).toHaveLength(1);
	});

	it("import keeps the link when the file names the linked tablet", () => {
		const d = tabletDraftFrom({ model: ctl.name, device_id: ctl._id }, ctl);
		applyImport(d, profile("wacom ctl 472"), []);
		expect(d.linked).toBe(ctl);
		expect(d.card.device_id).toBe("d1");
		expect(d.card.model).toBe("Wacom CTL-472");
	});

	it("picking a device sets model and clears keep-as-typed", () => {
		const d = tabletDraftFrom({ model: "my tablet", link: "manual" }, null);
		pickDevice(d, ctl);
		expect(d.card).toMatchObject({ model: "Wacom CTL-472", device_id: "d1", link: null });
		expect(d.keptModel).toBeNull();
		expect(d.linked).toBe(ctl);
	});

	it("unlinking keeps the name as typed", () => {
		const d = tabletDraftFrom({ model: ctl.name, device_id: ctl._id }, ctl);
		unlinkDevice(d);
		expect(d.card).toMatchObject({ model: "Wacom CTL-472", device_id: null, link: "manual" });
		expect(d.keptModel).toBe("Wacom CTL-472");
		expect(d.linked).toBeNull();
	});

	it("typing back to a kept name restores the flag", () => {
		const d = tabletDraftFrom(undefined, null);
		typeModel(d, "odd tablet");
		keepTyped(d);
		typeModel(d, "odd tablet 2");
		expect(d.card.link).toBeNull();
		typeModel(d, "odd tablet");
		expect(d.card.link).toBe("manual");
	});

	it("typing a model drops a leftover link to a deleted device", () => {
		// Linked in the data, but the device is gone, so nothing is `linked` and the input shows.
		const d = tabletDraftFrom({ model: "old", device_id: "gone" as Id<"devices"> }, null);
		typeModel(d, "new tablet");
		expect(d.card.device_id).toBeNull();
	});

	it("removing every filter sends an empty list", () => {
		const d = tabletDraftFrom({ model: "x", filters: profile("x").filters }, null);
		d.card.filters = [];
		expect(tabletPatch(d).tablet?.filters).toEqual([]);
	});

	it("tabletPatch drops empty values", () => {
		const d = tabletDraftFrom({ model: "x", area_w: 80 }, null);
		d.card.area_h = null;
		expect(tabletPatch(d)).toEqual({ tablet: { model: "x", area_w: 80, filters: [] } });
	});

	it("tabletChanged ignores key order and nulls", () => {
		const a = tabletDraftFrom({ model: "x", area_w: 80 }, null);
		const b = tabletDraftFrom({ area_w: 80, model: "x" }, null);
		b.card.rotation = null;
		expect(tabletChanged(a, b)).toBe(false);
		b.card.area_w = 81;
		expect(tabletChanged(a, b)).toBe(true);
	});

	it("tabletChanged sees a new link", () => {
		const a = tabletDraftFrom({ model: ctl.name }, null);
		const b = tabletDraftFrom({ model: ctl.name }, null);
		pickDevice(b, ctl);
		expect(tabletChanged(a, b)).toBe(true);
	});

	it("an untitled filter and blank settings are left out", () => {
		const d = tabletDraftFrom({ model: "x" }, null);
		d.card.filters = [
			{ path: "", settings: [{ property: "", value: "" }] },
			{
				path: "My.Filter",
				settings: [
					{ property: "Strength", value: "2" },
					{ property: " ", value: "" }
				]
			}
		];
		expect(tabletPatch(d).tablet?.filters).toEqual([
			{ path: "My.Filter", settings: [{ property: "Strength", value: "2" }] }
		]);
	});
});
