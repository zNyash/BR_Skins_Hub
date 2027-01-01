import { describe, expect, it } from "vitest";
import type { Id } from "$convex/_generated/dataModel";
import type { PickerDevice } from "$lib/setup/device-catalog";
import type { OtdProfile } from "$lib/setup/otd";
import {
	applyImport,
	keepTyped,
	pickDevice,
	replaceWithTyped,
	tabletDraftFrom,
	tabletPatch,
	typeModel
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

	it("keeping a typed name in place of a linked device unlinks it", () => {
		const d = tabletDraftFrom(undefined, null);
		pickDevice(d, ctl);
		replaceWithTyped(d, "My own tablet");
		expect(d.card).toMatchObject({ device_id: null, model: "My own tablet", link: "manual" });
		expect(d.linked).toBeNull();
		typeModel(d, "My own tablet!");
		expect(d.card.link).toBeNull();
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
